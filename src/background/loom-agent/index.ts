import { ExtMessage, onMessageObservable, sendMessage } from "@/lib/message";
import {
  Observable,
  share,
  filter,
  debounceTime,
  switchMap,
  EMPTY,
  tap,
  timeout,
  catchError,
  from,
  map,
} from "rxjs";
import uuid from "@/lib/uuid";
import { Suggestion } from "@loom/shared";
import type Behavior from "@/lib/behavior";
import { TextContext } from "@/lib/behavior";
import { disabledSites, loomAgentEnabled } from "@/lib/storage";
import { invokeEdgeFunction } from "@/lib/supabase";
import type { BrowserContext } from "@loom/shared";

export type BehaviorObservable = Observable<ExtMessage<"dispatchBehavior">>;

class LoomAgent {
  private static instance: LoomAgent;
  private behaviorObservable: BehaviorObservable;

  private constructor() {
    this.behaviorObservable =
      onMessageObservable("dispatchBehavior").pipe(share());

    this.behaviorObservable
      .pipe(
        filter((message) => {
          if (message.data.type === "text-event") {
            const data = message.data.data;
            if (!data) return false;
            return true;
          }
          return false;
        }),
        debounceTime(500),
        switchMap((message) => {
          console.log("[loom] message", message);

          if (message.data.type !== "text-event") {
            return EMPTY;
          }

          const behavior: Behavior<"text-event"> = message.data;
          if (behavior.data?.isComposing) {
            return EMPTY;
          }

          const tabId = message.sender.tab?.id ?? 0;
          if (!tabId) {
            return EMPTY;
          }

          // 先检查全局开关，其次检查站点禁用
          return from(this.isGloballyEnabled()).pipe(
            filter((enabled) => enabled),
            switchMap(() => from(this.isCurrentSiteDisabled(tabId))),
            filter((isDisabled) => !isDisabled),
            switchMap(() =>
              from(browser.tabs.query({ currentWindow: true, frozen: false })),
            ),
            map((tabs) => {
              const browserContext: BrowserContext = {
                id: uuid(),
                cursorInfo: {
                  ...behavior.data?.textContext,
                  isComposing: behavior.data?.isComposing,
                },
                tabInfo: {
                  currentTab: tabs.find((tab) => tab.active)!,
                  tabs,
                },
              };
              return browserContext;
            }),
            switchMap((context) => this.generateSuggestions(context)),
            timeout(10000),
            tap((suggestions) => {
              console.log("[loom] suggestions", suggestions);
            }),
            filter((suggestions) => suggestions.length > 0),
            map((suggestions) => suggestions[0]),
            tap((suggestion) => this.sendSuggestion(suggestion, tabId)),
            catchError((_err) => {
              // ignore cancellation and missing config errors to avoid breaking main flow
              return EMPTY;
            }),
          );
        }),
      )
      .subscribe();
  }

  private generateSuggestions(
    context: BrowserContext,
  ): Observable<Suggestion[]> {
    return new Observable<Suggestion[]>((subscriber) => {
      const abortController = new AbortController();

      invokeEdgeFunction<{ suggestions: Suggestion[] }>("generate-suggestion", {
        body: {
          browserContext: context,
        },
        signal: abortController.signal,
      })
        .then((response) => {
          const suggestions = response.data?.suggestions ?? [];
          subscriber.next(suggestions);
          subscriber.complete();
        })
        .catch((error) => {
          subscriber.error(error);
        });

      // 当Observable被取消订阅时调用abort
      return () => {
        abortController.abort();
      };
    });
  }

  private async isCurrentSiteDisabled(tabId: number): Promise<boolean> {
    try {
      const disabledList = await disabledSites.getValue();
      const tab = await browser.tabs.get(tabId);
      const url = tab.url ?? "";
      let host = "";
      try {
        host = new URL(url).hostname;
      } catch {
        // ignore
      }
      if (!host) return false;
      return disabledList?.includes(host) ?? false;
    } catch {
      return false;
    }
  }

  private async isGloballyEnabled(): Promise<boolean> {
    try {
      const enabled = await loomAgentEnabled.getValue();
      return enabled ?? true;
    } catch {
      return true;
    }
  }

  private sendSuggestion(suggestion: Suggestion, tabId: number) {
    sendMessage("dispatchSuggestion", suggestion, tabId);
  }

  /**
   * 限制文本上下文的长度
   * @param textContext 原始文本上下文
   * @returns 处理后的文本上下文
   */
  private limitTextContextLength(
    textContext?: TextContext,
  ): TextContext | undefined {
    if (!textContext) return textContext;

    const MAX_LENGTH = 200;

    return {
      beforeCursor: textContext.beforeCursor
        ? this.truncateTextBefore(textContext.beforeCursor, MAX_LENGTH)
        : textContext.beforeCursor,
      afterCursor: textContext.afterCursor
        ? this.truncateTextAfter(textContext.afterCursor, MAX_LENGTH)
        : textContext.afterCursor,
      selectedText: textContext.selectedText,
      placeholder: textContext.placeholder,
    };
  }

  /**
   * 截断文本到指定长度（保留最后 maxLength 个字符，适用于 beforeCursor）
   * @param text 原始文本
   * @param maxLength 最大长度
   * @returns 截断后的文本
   */
  private truncateTextBefore(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    return text.slice(-maxLength);
  }

  /**
   * 截断文本到指定长度（保留最前面 maxLength 个字符，适用于 afterCursor）
   * @param text 原始文本
   * @param maxLength 最大长度
   * @returns 截断后的文本
   */
  private truncateTextAfter(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength);
  }

  public static getInstance(): LoomAgent {
    if (!LoomAgent.instance) {
      LoomAgent.instance = new LoomAgent();
    }
    return LoomAgent.instance;
  }
}

const loomAgent = LoomAgent.getInstance();

export default loomAgent;

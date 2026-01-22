import { ExtMessage, sendMessage } from "@/lib/message";
import {
  Observable,
  filter,
  debounceTime,
  switchMap,
  EMPTY,
  tap,
  timeout,
  catchError,
  from,
  map,
  forkJoin,
} from "rxjs";
import uuid from "@/lib/uuid";
import { Suggestion, limitBrowserContext } from "@loom/shared";
import { type Behavior } from "@loom/shared";
import {
  disabledSites,
  loomAgentEnabled,
  flexbarOnlyMode,
} from "@/lib/storage";
import { invokeEdgeFunction } from "@/lib/supabase";
import type { BrowserContext, ClipboardInfo, CursorInfo } from "@loom/shared";
import behaviorHistory from "../behavior-history";
import { tabBehaviorObservable } from "../tab-behavior-observable";
import { caseCollector } from "../case-collector";
import flexbarClient from "../flexbar-client";

export type TabBehaviorObservable = Observable<ExtMessage<"dispatchBehavior">>;

class LoomAgent {
  private static instance: LoomAgent;

  private constructor() {
    tabBehaviorObservable
      .pipe(
        tap((message) => {
          console.log("[loom] behavior", message.data);
        }),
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
          if (message.data.type !== "text-event") {
            return EMPTY;
          }

          const behavior = message.data as Behavior<"text-event">;
          if (behavior.data?.isComposing) {
            return EMPTY;
          }

          const tabId = message.sender.tab?.id ?? 0;
          if (!tabId) {
            return EMPTY;
          }

          // 并行检查全局开关、站点禁用状态和查询标签页
          return forkJoin({
            enabled: from(this.isGloballyEnabled()),
            siteDisabled: from(this.isCurrentSiteDisabled(tabId)),
            tabs: from(
              browser.tabs.query({ currentWindow: true, frozen: false }),
            ),
            clipboardText: from(
              sendMessage("getClipboardText", undefined, tabId),
            ),
          }).pipe(
            filter(({ enabled, siteDisabled }) => enabled && !siteDisabled),
            map(({ tabs, clipboardText }) => {
              const cursorInfo: CursorInfo = {
                ...behavior.data?.textContext,
                isComposing: behavior.data?.isComposing,
              };

              const behaviors: Behavior[] = behaviorHistory.getLast(20);

              const clipboardInfo: ClipboardInfo | undefined = clipboardText
                ? { text: clipboardText }
                : undefined;

              const browserContext: BrowserContext = {
                id: uuid(),
                cursorInfo,
                tabInfo: {
                  currentTab: tabs.find((tab) => tab.active)!,
                  tabs,
                },
                behaviorHistory: behaviors,
                clipboard: clipboardInfo,
              };

              // 限制 BrowserContext 中各个字段的大小
              return limitBrowserContext(browserContext);
            }),
            switchMap((context) =>
              this.generateSuggestions(context).pipe(
                map((suggestions) => ({
                  suggestions,
                  contextText: context.cursorInfo?.beforeCursor,
                })),
              ),
            ),
            timeout(10000),
            tap(({ suggestions }) => {
              console.log("[loom] suggestions", suggestions);
            }),
            filter(({ suggestions }) => suggestions.length > 0),
            map(({ suggestions, contextText }) => ({
              suggestion: suggestions[0],
              contextText,
            })),
            tap(({ suggestion, contextText }) => {
              // Check flexbarOnlyMode and flexbar connection status to decide whether to send to content script
              Promise.all([
                flexbarOnlyMode.getValue(),
                Promise.resolve(flexbarClient.getStatus().connected),
              ]).then(([isFlexbarOnly, isFlexbarConnected]) => {
                // 如果 flexbarOnlyMode 关闭，或者 flexbarOnlyMode 开启但 flexbar 未连接，则在浏览器中显示
                if (!isFlexbarOnly || (isFlexbarOnly && !isFlexbarConnected)) {
                  this.sendSuggestion(suggestion, tabId);
                }
              });
              // Send to Flexbar only if connected AND suggestion enabled
              try {
                if (flexbarClient.shouldSendSuggestions()) {
                  flexbarClient.sendSuggestions(
                    [suggestion],
                    true,
                    contextText,
                  );
                }
              } catch (error) {
                console.error("[loom] Failed to send to Flexbar:", error);
              }
            }),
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
      const startTime = Date.now();

      const behaviors = behaviorHistory.getLast(10);
      console.log("[loom] last 10 behaviors", behaviors);

      invokeEdgeFunction<{ suggestions: Suggestion[] }>("generate-suggestion", {
        body: {
          browserContext: context,
        },
        signal: abortController.signal,
      })
        .then((response) => {
          const duration = Date.now() - startTime;
          const suggestions = response.data?.suggestions ?? [];

          // Collect success case
          caseCollector.collectSuccess(context, suggestions, duration);

          subscriber.next(suggestions);
          subscriber.complete();
        })
        .catch((error) => {
          const duration = Date.now() - startTime;

          // Collect failure case
          const errorMessage =
            error instanceof Error ? error.message : String(error);
          caseCollector.collectFailure(context, duration, errorMessage);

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

  public static getInstance(): LoomAgent {
    if (!LoomAgent.instance) {
      LoomAgent.instance = new LoomAgent();
    }
    return LoomAgent.instance;
  }
}

const loomAgent = LoomAgent.getInstance();

export default loomAgent;

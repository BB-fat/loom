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
} from "rxjs";
import uuid from "@/lib/uuid";
import { Suggestion, limitBrowserContext } from "@loom/shared";
import { type Behavior } from "@loom/shared";
import { disabledSites, loomAgentEnabled } from "@/lib/storage";
import { invokeEdgeFunction } from "@/lib/supabase";
import type { BrowserContext, CursorInfo } from "@loom/shared";
import behaviorHistory from "../behavior-history";
import { tabBehaviorObservable } from "../tab-behavior-observable";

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

          // 先检查全局开关，其次检查站点禁用
          return from(this.isGloballyEnabled()).pipe(
            filter((enabled) => enabled),
            switchMap(() => from(this.isCurrentSiteDisabled(tabId))),
            filter((isDisabled) => !isDisabled),
            switchMap(() =>
              from(browser.tabs.query({ currentWindow: true, frozen: false })),
            ),
            map((tabs) => {
              const cursorInfo: CursorInfo = {
                ...behavior.data?.textContext,
                isComposing: behavior.data?.isComposing,
              };

              const browserContext: BrowserContext = {
                id: uuid(),
                cursorInfo,
                tabInfo: {
                  currentTab: tabs.find((tab) => tab.active)!,
                  tabs,
                },
              };

              // 限制 BrowserContext 中各个字段的大小
              return limitBrowserContext(browserContext);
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

      const behaviors = behaviorHistory.getLast(10);
      console.log("[loom] last 10 behaviors", behaviors);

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

  public static getInstance(): LoomAgent {
    if (!LoomAgent.instance) {
      LoomAgent.instance = new LoomAgent();
    }
    return LoomAgent.instance;
  }
}

const loomAgent = LoomAgent.getInstance();

export default loomAgent;

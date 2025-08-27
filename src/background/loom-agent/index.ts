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
} from "rxjs";
import uuid from "@/lib/uuid";
import Suggestion from "@/lib/suggestion";
import { renderPrompt } from "@/lib/prompt";
import { requestLLM$ } from "./llm";
import type Behavior from "@/lib/behavior";
import { CaretEvent } from "@/lib/behavior";
import { promptTemplate, disabledSites, loomAgentEnabled } from "@/lib/storage";
import { PromptTemplate } from "@/lib/prompt/templete";

export type BehaviorObservable = Observable<ExtMessage<"dispatchBehavior">>;

class LoomAgent {
  private static instance: LoomAgent;
  private behaviorObservable: BehaviorObservable;

  private currentTabId: number | null = null;

  private constructor() {
    this.behaviorObservable =
      onMessageObservable("dispatchBehavior").pipe(share());

    this.behaviorObservable
      .pipe(
        filter((message) => {
          if (message.data.type === "caret-event") {
            const data = message.data.data as CaretEvent;
            if (!data) return false;
            if (data.isComposing) return false;
            return true;
          } else if (message.data.type === "caret-lost") {
            return true;
          }
          return false;
        }),
        debounceTime(500),
        switchMap((message) => {
          console.log("[loom] message", message);
          const behavior = message.data;
          const tabId = message.sender.tab?.id ?? 0;
          if (behavior.type === "caret-lost" || !tabId) {
            return EMPTY;
          }

          // 先检查全局开关，其次检查站点禁用
          return from(this.isGloballyEnabled()).pipe(
            filter((enabled) => enabled),
            switchMap(() => from(this.isCurrentSiteDisabled(tabId))),
            filter((isDisabled) => !isDisabled),
            switchMap(() => from(this.buildPromptFromBehavior(behavior))),
            filter((prompt): prompt is string => prompt !== null),
            tap((prompt) => {
              console.log("[loom] prompt", prompt);
            }),
            switchMap((prompt) => requestLLM$(prompt)),
            timeout(10000),
            filter((text) => Boolean(text) && text !== "NULL"),
            tap((text) => this.sendSuggestion(text, tabId)),
            catchError((_err) => {
              // ignore cancellation and missing config errors to avoid breaking main flow
              return EMPTY;
            }),
          );
        }),
      )
      .subscribe();

    browser.tabs.onActivated.addListener((activeInfo) => {
      this.currentTabId = activeInfo.tabId;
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

  private sendSuggestion(suggestion: string, tabId: number) {
    console.log("[loom] suggestion:", suggestion);
    const s: Suggestion = {
      id: uuid(),
      type: "text-suggestion",
      data: suggestion,
    };
    sendMessage("dispatchSuggestion", s, tabId);
  }

  private async buildPromptFromBehavior(
    behavior: Behavior,
  ): Promise<string | null> {
    const templateSpec = await promptTemplate.getValue();
    const template = new PromptTemplate(templateSpec);

    const input = behavior.data?.inputValue ?? "";

    const tabs = await browser.tabs.query({
      status: "complete",
      currentWindow: true,
      frozen: false,
    });

    const currentTab = tabs.find((tab) => tab.active);

    const data: PromptData = {
      input,
      tabs,
      currentTab,
    };

    // 数据验证检查：如果所有字段都为空，返回 null
    if (!isPromptDataAvaliable(data)) {
      return null;
    }

    console.log("[loom] prompt data", data);

    return renderPrompt<PromptData>(template, data);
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

interface PromptData {
  /** @deprecated 请使用 textContext 替代 */
  input?: string;

  /**
   * 文本上下文
   *
   * - beforeCursor: 光标前的文本
   * - afterCursor: 光标后的文本
   * - selectedText: 选中的文本
   * - placeholder: 元素的 placeholder 属性值
   */
  textContext?: {
    beforeCursor?: string;
    afterCursor?: string;
    selectedText?: string;
    placeholder?: string;
  };

  tabs?: Browser.tabs.Tab[];
  currentTab?: Browser.tabs.Tab;
}

type PromptDataKey = keyof PromptData;

// 至少需要一个非空字段，才需要调用 LLM
const requiredFields: PromptDataKey[] = ["input", "currentTab"];

/**
 * 检查 PromptData 中的所有字段值是否都为空
 * 空值判断标准：null, undefined, 空字符串, 仅包含空白字符的字符串
 */
function isPromptDataAvaliable(data: PromptData): boolean {
  return requiredFields.some(
    (key) => data[key] !== null && data[key] !== undefined && data[key] !== "",
  );
}

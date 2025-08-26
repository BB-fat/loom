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
import { promptTemplate } from "@/lib/storage";
import { PromptTemplate } from "@/lib/prompt/templete";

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

          return from(this.buildPromptFromBehavior(behavior)).pipe(
            filter((prompt) => prompt !== null),
            tap((prompt) => {
              console.log("[loom] prompt", prompt);
            }),
            switchMap((prompt) =>
              requestLLM$(prompt).pipe(
                filter((text) => Boolean(text) && text !== "NULL"),
                tap((text) => this.sendSuggestion(text, tabId)),
                timeout(15000),
                catchError((_err) => {
                  // ignore cancellation and missing config errors to avoid breaking main flow
                  return EMPTY;
                }),
              ),
            ),
          );
        }),
      )
      .subscribe();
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
    const data: PromptData = {
      input,
    };

    // 数据验证检查：如果所有字段都为空，返回 null
    if (isPromptDataEmpty(data)) {
      return null;
    }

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
  input?: string;
}

/**
 * 检查 PromptData 中的所有字段值是否都为空
 * 空值判断标准：null, undefined, 空字符串, 仅包含空白字符的字符串
 */
function isPromptDataEmpty(data: PromptData): boolean {
  const values = Object.values(data);
  return values.every(
    (value) =>
      value === null ||
      value === undefined ||
      (typeof value === "string" && value.trim() === ""),
  );
}

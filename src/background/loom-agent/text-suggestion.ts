import {
  debounceTime,
  EMPTY,
  filter,
  catchError,
  timeout,
  switchMap,
  tap,
} from "rxjs";
import { BehaviorObservable } from ".";
import type Behavior from "@/lib/behavior";
import { sendMessage } from "@/lib/message";
import Suggestion from "@/lib/suggestion";
import uuid from "@/lib/uuid";
import { renderPrompt, Template } from "@/lib/prompt";
import { requestLLM$ } from "./llm";
import { CaretEvent } from "@/lib/behavior";

export default class TextSuggestion {
  constructor(behaviorObservable: BehaviorObservable) {
    behaviorObservable
      .pipe(
        filter((message) => {
          if (message.data.type === "caret-event") {
            const data = message.data.data as CaretEvent;
            if (!data) {
              return false;
            }
            if (data.isComposing) {
              return false;
            }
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
          return requestSuggestion$(behavior).pipe(
            filter((text) => Boolean(text) && text !== "NULL"),
            tap((text) => sendSuggestion(text, tabId)),
            timeout(15000),
            catchError((_err) => {
              // 忽略取消与配置缺失等错误，避免中断主流
              // console.warn("LLM request error:", err);
              return EMPTY;
            }),
          );
        }),
      )
      .subscribe();
  }
}

function sendSuggestion(suggestion: string, tabId: number) {
  console.log("[loom] suggestion:", suggestion);
  const s: Suggestion = {
    id: uuid(),
    type: "text-suggestion",
    data: suggestion,
  };
  sendMessage("dispatchSuggestion", s, tabId);
}

function buildPromptFromBehavior(behavior: Behavior): string {
  const template = Template.createDefault();
  const input = behavior.data?.inputValue ?? "";
  return renderPrompt(template, { input });
}

function requestSuggestion$(behavior: Behavior) {
  const prompt = buildPromptFromBehavior(behavior);
  console.log("[loom] prompt", prompt);
  return requestLLM$(prompt);
}

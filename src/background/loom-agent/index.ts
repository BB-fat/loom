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
} from "rxjs";
import uuid from "@/lib/uuid";
import Suggestion from "@/lib/suggestion";
import { renderPrompt, Template } from "@/lib/prompt";
import { requestLLM$ } from "./llm";
import type Behavior from "@/lib/behavior";
import { CaretEvent } from "@/lib/behavior";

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

          const prompt = this.buildPromptFromBehavior(behavior);
          console.log("[loom] prompt", prompt);

          return requestLLM$(prompt).pipe(
            filter((text) => Boolean(text) && text !== "NULL"),
            tap((text) => this.sendSuggestion(text, tabId)),
            timeout(15000),
            catchError((_err) => {
              // ignore cancellation and missing config errors to avoid breaking main flow
              return EMPTY;
            }),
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

  private buildPromptFromBehavior(behavior: Behavior): string {
    const template = Template.createDefault();
    const input = behavior.data?.inputValue ?? "";
    return renderPrompt(template, { input });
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

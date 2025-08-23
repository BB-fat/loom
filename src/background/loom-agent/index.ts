import { ExtMessage, onMessageObservable } from "@/lib/message";
import { Observable, share } from "rxjs";
import TextSuggestion from "./text-suggestion";

export type BehaviorObservable = Observable<ExtMessage<"dispatchBehaviors">>;

class LoomAgent {
  private static instance: LoomAgent;
  private behaviorObservable: BehaviorObservable;

  private textSuggestion: TextSuggestion;

  private constructor() {
    this.behaviorObservable =
      onMessageObservable("dispatchBehaviors").pipe(share());

    this.textSuggestion = new TextSuggestion(this.behaviorObservable);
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

import { ExtMessage, onMessageObservable } from "@/lib/message";
import { Observable, share } from "rxjs";

class LoomAgent {
  private static instance: LoomAgent;
  private behaviorObservable: Observable<ExtMessage<"dispatchBehaviors">>;
  private constructor() {
    this.behaviorObservable =
      onMessageObservable("dispatchBehaviors").pipe(share());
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

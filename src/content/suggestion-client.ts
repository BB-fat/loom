import { ExtMessage, onMessageObservable } from "@/lib/message";
import { Observable, share } from "rxjs";

class SuggestionClient {
  private static instance: SuggestionClient;

  public readonly suggestionObservable: Observable<
    ExtMessage<"dispatchSuggestion">
  >;

  private constructor() {
    this.suggestionObservable =
      onMessageObservable("dispatchSuggestion").pipe(share());
  }

  public static getInstance(): SuggestionClient {
    if (!SuggestionClient.instance) {
      SuggestionClient.instance = new SuggestionClient();
    }
    return SuggestionClient.instance;
  }
}

const suggestionClient = SuggestionClient.getInstance();

export default suggestionClient;

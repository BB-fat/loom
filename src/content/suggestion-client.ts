class SuggestionClient {
  private static instance: SuggestionClient;
  private constructor() {}

  public static getInstance(): SuggestionClient {
    if (!SuggestionClient.instance) {
      SuggestionClient.instance = new SuggestionClient();
    }
    return SuggestionClient.instance;
  }
}

const suggestionClient = SuggestionClient.getInstance();

export default suggestionClient;

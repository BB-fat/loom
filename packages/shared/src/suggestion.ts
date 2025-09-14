export interface SuggestionTypeMap {
  "text-suggestion": string;
}

export type SuggestionType = keyof SuggestionTypeMap;

export interface Suggestion<T extends SuggestionType = SuggestionType> {
  id: string;
  type: T;
  data: SuggestionTypeMap[T];
}

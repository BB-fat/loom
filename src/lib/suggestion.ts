export interface SuggestionTypeMap {
  "text-suggestion": string;
}

export type SuggestionType = keyof SuggestionTypeMap;

export default interface Suggestion<T extends SuggestionType = SuggestionType> {
  id: string;
  type: T;
  data: SuggestionTypeMap[T];
}

export default interface Suggestion {
  id: string;
  type: SuggestionType;
  data?: SuggestionData;
}

export type SuggestionType = "text-suggestion";

export type SuggestionData = TextSuggestion;

export type TextSuggestion = string;

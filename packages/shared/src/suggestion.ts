export interface SuggestionTypeMap {
  "text-suggestion": string;
}

export type SuggestionType = keyof SuggestionTypeMap;

export interface Suggestion<T extends SuggestionType = SuggestionType> {
  id: string;
  type: T;
  data: SuggestionTypeMap[T];
}

export type SuggestionStatus =
  | "created"
  | "displayed"
  | "accepted"
  | "rejected";

// Database schema for suggestions table
export interface SuggestionRecord {
  id: string;
  created_at: string;
  updated_at: string;
  user_id: string;
  type: string;
  status: SuggestionStatus;
  displayed_at: string | null;
  accepted_at: string | null;
  rejected_at: string | null;
  tokens_consumed: number;
  model_used: string;
  generation_duration_ms: number;
}

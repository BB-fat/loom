export interface SuggestionSchema {
  id: string;
  created_at: Date;
  updated_at: Date;
  user_id: string;
  type: string;
  status: SuggestionStatus;
  displayed_at: Date | null;
  accepted_at: Date | null;
  rejected_at: Date | null;
  tokens_consumed: number;
  model_used: string;
  generation_duration_ms: number;
}

export type SuggestionStatus =
  | "created"
  | "displayed"
  | "accepted"
  | "rejected";

export interface InvitationCodeSchema {
  id: number;
  created_at: Date;
  used_at: Date | null;
  used_by: string | null;
  status: InvitationCodeStatus;
  expires_at: Date | null;
  code: string;
}

export type InvitationCodeStatus = "available" | "used" | "expired";

export interface UserProfileSchema {
  user_id: string;
  updated_at: Date;
  status: string;
  user_identity?: string | null;
  user_identity_enabled?: boolean;
  user_identity_prompt?: string | null;
}

export type UserProfileStatus = "pending" | "active" | "disabled";

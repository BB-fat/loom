# Change: Add User Identity for Industry-Specific Prediction

## Why

Current prediction model is trained on general corpus and has limited accuracy for specific vertical industries (legal, medical, programming, e-commerce, etc.). Users need the ability to customize prediction content based on their industry terminology, expression preferences, and common phrases to improve input efficiency.

## What Changes

- **Popup Settings UI**: Add a new "User Identity" (用户身份) settings group with:
  - A text input field limited to 10 characters for user identity input (e.g., "会计师", "程序员")
  - A toggle switch to enable/disable the identity-based prediction enhancement
  - An "Edit" link to modify the identity after it's set
  - All UI interactions invoke edge functions (no direct database updates from client)
- **Database Schema**: Extend `user_profiles` table with new columns:
  - `user_identity` (text, nullable) - stores the user's professional identity
  - `user_identity_enabled` (boolean, default false) - enables/disables the feature
  - `user_identity_prompt` (text, nullable) - cached generated identity context prompt
  - **Note**: Client cannot directly modify these columns; all updates go through edge functions
- **New Edge Function `update-user-identity`**: Encapsulates all user_profile identity updates
  - Accepts `identity` (string|null) and `enabled` (boolean) parameters
  - Validates and updates `user_identity` and `user_identity_enabled` columns in `user_profiles` table
  - Automatically triggers identity prompt generation when enabling with valid identity
  - Automatically clears cached prompt when disabling or clearing identity
  - Returns success/failure status with error details
  - **Rationale**: `user_profiles` table lacks RLS policies for client-side updates; edge function provides secure, controlled access with service role
- **New Edge Function `generate-identity-prompt`**: Internal function for identity prompt generation
  - Called by `update-user-identity` edge function (not directly by client)
  - Accepts user identity string as input
  - Calls LLM to generate industry-specific context prompt (limited to 200 tokens)
  - Stores the generated prompt in `user_profiles.user_identity_prompt`
  - Can be reused by other edge functions if needed
- **Edge Function `generate-suggestion`**: Read-only access to identity context
  - Reads pre-generated `user_identity_prompt` from `user_profiles` table
  - Injects cached identity context into prediction prompt when enabled
  - No prompt generation logic - single responsibility

## Impact

- Affected specs: `user-identity` (new capability)
- Affected code:
  - `supabase/migrations/20251209_add_user_identity_fields.sql` - Database schema migration (NEW)
  - `packages/shared/src/schema.ts` - Extend UserProfileSchema with identity fields
  - `src/lib/user-profile.ts` - Add `updateUserIdentity` function to call `update-user-identity` edge function (replaces direct database updates)
  - `src/popup/App.tsx` - Add user identity settings component (calls edge function instead of direct updates)
  - `supabase/functions/update-user-identity/` - **NEW** Edge Function for secure user_profile updates with automatic prompt generation
  - `supabase/functions/generate-identity-prompt/` - **NEW** Internal Edge Function for identity prompt generation (called by update-user-identity)
  - `supabase/functions/generate-suggestion/prompt.ts` - Extend prompt template with identity context section
  - `supabase/functions/generate-suggestion/index.ts` - Read cached identity prompt from user_profiles

# Tasks: Add User Identity

## 1. Database Schema
- [x] 1.1 Review migration file `supabase/migrations/20251209_add_user_identity_fields.sql`
- [x] 1.2 Run migration: `supabase migration up` (development)
- [x] 1.3 Verify columns added: `user_identity`, `user_identity_enabled`, `user_identity_prompt`
- [x] 1.4 Deploy migration to production database

## 2. Shared Types
- [x] 2.1 Update `UserProfileSchema` in `packages/shared/src/schema.ts` to include new fields
- [x] 2.2 Export types for identity settings

## 3. Internal Function: generate-identity-prompt
- [x] 3.1 Create `supabase/functions/generate-identity-prompt/index.ts` as internal function
- [x] 3.2 Remove JWT authentication (will be called by other edge functions, not directly by client)
- [x] 3.3 Accept `userId` and `identity` as function parameters (not from HTTP request)
- [x] 3.4 Create identity prompt template with three key parts:
  - Typical input tasks for the identity
  - Typical input examples
  - Prediction direction guidance
- [x] 3.5 Implement LLM call to generate identity context (limit 200 tokens)
- [x] 3.6 Store generated prompt in `user_profiles.user_identity_prompt` column using service role
- [x] 3.7 Return generated prompt string or throw error on failure
- [x] 3.8 Make function exportable for use by other edge functions

## 4. New Edge Function: update-user-identity
- [x] 4.1 Create `supabase/functions/update-user-identity/index.ts`
- [x] 4.2 Implement JWT authentication (same pattern as generate-suggestion)
- [x] 4.3 Define request schema: `{ identity?: string | null, enabled?: boolean }`
- [x] 4.4 Implement validation:
  - Identity string max 10 characters
  - At least one parameter (identity or enabled) must be provided
- [x] 4.5 Implement update logic for identity field:
  - Update `user_profiles.user_identity` with provided value
  - If identity changed and feature enabled, call `generate-identity-prompt`
- [x] 4.6 Implement update logic for enabled field:
  - When enabling: update `user_identity_enabled` to true, generate prompt if missing
  - When disabling: update `user_identity_enabled` to false, clear `user_identity_prompt`
- [x] 4.7 Implement clear identity logic:
  - When identity is null: clear identity, disable feature, clear cached prompt
- [x] 4.8 Return updated user profile data on success
- [x] 4.9 Add error handling with appropriate HTTP status codes (400, 401, 500)

## 5. User Profile API (Client Library)
- [x] 5.1 Replace `updateUserIdentity` function in `src/lib/user-profile.ts` to call `update-user-identity` edge function
- [x] 5.2 Replace `updateUserIdentityEnabled` function to call `update-user-identity` edge function
- [x] 5.3 Remove `generateIdentityPrompt` function (now handled automatically by edge function)
- [x] 5.4 Add combined `updateUserIdentitySettings` function that accepts both parameters
- [x] 5.5 Ensure real-time subscription in `createUserProfileObservable` syncs identity changes

## 6. Popup UI
- [x] 6.1 Update user identity input component to call new edge function API
- [x] 6.2 Update toggle switch to call new edge function API
- [x] 6.3 Update "修改" (Edit) link to call new edge function API
- [x] 6.4 Remove direct Supabase client calls from UI components
- [x] 6.5 Update error handling to display edge function error messages
- [x] 6.6 Test combined operations (e.g., set identity and enable in one call)

## 7. Edge Function: generate-suggestion (Modification)
- [x] 7.1 Modify `promptTemplate` in `prompt.ts` to include optional identity context section
- [x] 7.2 Update `generate-suggestion/index.ts` to read `user_identity_enabled` and `user_identity_prompt` from `user_profiles`
- [x] 7.3 Inject cached identity prompt into rendered template when enabled
- [x] 7.4 No prompt generation logic - read-only access to cached prompt

## 8. Validation
- [x] 8.1 Test identity input with various industry terms (会计师, 程序员, 律师, etc.)
- [x] 8.2 Verify update-user-identity properly calls generate-identity-prompt
- [x] 8.3 Confirm generate-suggestion correctly reads and injects cached prompt
- [x] 8.4 Test toggle on/off behavior and prompt clearing
- [x] 8.5 Verify cross-browser sync (identity set in Chrome appears in Firefox)
- [x] 8.6 Test edge cases: empty identity, identity change, prompt regeneration
- [x] 8.7 Test validation errors: identity > 10 chars, invalid requests
- [x] 8.8 Verify authentication: unauthenticated requests return 401

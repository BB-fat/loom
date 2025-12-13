# user-identity Specification

## Purpose
TBD - created by archiving change add-user-identity. Update Purpose after archive.
## Requirements
### Requirement: User Identity Configuration
The system SHALL provide a user identity configuration feature in the popup settings that allows users to define their professional role or industry for personalized predictions, with data stored in the Supabase user_profiles table for cross-browser synchronization. All modifications to identity settings SHALL be performed through the `update-user-identity` edge function to ensure secure, controlled access without requiring RLS policies on the client side.

#### Scenario: User enters identity
- **WHEN** user types in the identity input field
- **THEN** the input SHALL be limited to 10 characters maximum
- **AND** the client SHALL call `update-user-identity` edge function with the identity value
- **AND** the edge function SHALL update the `user_profiles.user_identity` column
- **AND** the client SHALL NOT directly update the database

#### Scenario: User toggles identity feature
- **WHEN** user toggles the identity switch to ON
- **AND** a valid identity string exists
- **THEN** the client SHALL call `update-user-identity` edge function with `enabled: true`
- **AND** the edge function SHALL update `user_profiles.user_identity_enabled` to true
- **AND** the edge function SHALL automatically call `generate-identity-prompt` if no cached prompt exists
- **AND** identity-based prediction enhancement SHALL be enabled

#### Scenario: User disables identity feature
- **WHEN** user toggles the identity switch to OFF
- **THEN** the client SHALL call `update-user-identity` edge function with `enabled: false`
- **AND** the edge function SHALL update `user_profiles.user_identity_enabled` to false
- **AND** the edge function SHALL clear the cached `user_identity_prompt`
- **AND** predictions SHALL use the default prompt without identity context

#### Scenario: User modifies existing identity
- **WHEN** user clicks the "修改" (Edit) link
- **THEN** the identity input field SHALL become editable
- **AND** upon save, the client SHALL call `update-user-identity` edge function with the new identity
- **AND** the edge function SHALL update `user_profiles.user_identity`
- **AND** if identity feature is enabled, the edge function SHALL call `generate-identity-prompt` to regenerate the cached prompt

#### Scenario: Cross-browser synchronization
- **WHEN** user updates identity settings via the `update-user-identity` edge function
- **THEN** the changes SHALL be persisted to Supabase user_profiles table
- **AND** the settings SHALL be immediately available in other browsers via real-time subscription

### Requirement: Update User Identity Edge Function
The system SHALL provide a secure `update-user-identity` Edge Function to encapsulate all modifications to user identity settings in the `user_profiles` table, eliminating the need for RLS policies on direct client access and providing automatic prompt generation management.

#### Scenario: Update identity and enable feature
- **WHEN** the `update-user-identity` Edge Function is called
- **AND** request includes valid `identity` string and `enabled: true`
- **THEN** the function SHALL authenticate the user via JWT
- **AND** the function SHALL update `user_profiles.user_identity` with the provided identity
- **AND** the function SHALL update `user_profiles.user_identity_enabled` to true
- **AND** if no cached prompt exists OR identity changed, the function SHALL call `generate-identity-prompt`
- **AND** the function SHALL return success status with updated profile data

#### Scenario: Update identity only
- **WHEN** the `update-user-identity` Edge Function is called
- **AND** request includes only `identity` parameter (no `enabled` change)
- **THEN** the function SHALL update `user_profiles.user_identity`
- **AND** if feature is currently enabled, the function SHALL call `generate-identity-prompt` to regenerate cached prompt
- **AND** if feature is disabled, the function SHALL NOT generate a prompt

#### Scenario: Toggle feature on
- **WHEN** the `update-user-identity` Edge Function is called with `enabled: true`
- **AND** a valid identity already exists in the database
- **THEN** the function SHALL update `user_profiles.user_identity_enabled` to true
- **AND** if no cached prompt exists, the function SHALL call `generate-identity-prompt`
- **AND** the function SHALL return success status

#### Scenario: Toggle feature off
- **WHEN** the `update-user-identity` Edge Function is called with `enabled: false`
- **THEN** the function SHALL update `user_profiles.user_identity_enabled` to false
- **AND** the function SHALL set `user_profiles.user_identity_prompt` to NULL
- **AND** the function SHALL return success status

#### Scenario: Clear identity
- **WHEN** the `update-user-identity` Edge Function is called with `identity: null`
- **THEN** the function SHALL set `user_profiles.user_identity` to NULL
- **AND** the function SHALL set `user_profiles.user_identity_enabled` to false
- **AND** the function SHALL set `user_profiles.user_identity_prompt` to NULL
- **AND** the function SHALL return success status

#### Scenario: Authentication failure
- **WHEN** the `update-user-identity` Edge Function is called
- **AND** JWT authentication fails
- **THEN** the function SHALL return 401 Unauthorized status
- **AND** no database updates SHALL occur

#### Scenario: Validation failure
- **WHEN** the `update-user-identity` Edge Function is called
- **AND** identity string exceeds 10 characters
- **THEN** the function SHALL return 400 Bad Request with validation error
- **AND** no database updates SHALL occur

### Requirement: Identity Prompt Generation (Internal Function)
The system SHALL provide an internal `generate-identity-prompt` function to generate contextual prompts based on user identity, callable by other edge functions such as `update-user-identity`.

#### Scenario: Generate identity context prompt
- **WHEN** the `generate-identity-prompt` function is called by another edge function
- **AND** a valid user ID and identity string are provided
- **THEN** the function SHALL call LLM with the identity prompt template
- **AND** the generated prompt SHALL include:
  - Typical input tasks for the identity (1-3 items)
  - Typical input examples (2-3 representative phrases)
  - Prediction direction guidance
- **AND** the generated prompt SHALL be limited to 200 tokens
- **AND** the result SHALL be stored in `user_profiles.user_identity_prompt` column
- **AND** the function SHALL return the generated prompt string

#### Scenario: Identity prompt generation failure
- **WHEN** the `generate-identity-prompt` function is called
- **AND** LLM generation fails
- **THEN** the function SHALL throw an error
- **AND** the `user_profiles.user_identity_prompt` column SHALL remain unchanged
- **AND** the calling function SHALL handle the error appropriately

### Requirement: Prediction Prompt Integration
The `generate-suggestion` Edge Function SHALL read pre-generated identity context from the database and inject it into the prediction prompt when the feature is enabled.

#### Scenario: Include identity in prediction request
- **WHEN** `generate-suggestion` Edge Function is processing a prediction request
- **AND** the function reads the user's profile from `user_profiles` table
- **AND** `user_identity_enabled` is true
- **AND** `user_identity_prompt` contains cached context
- **THEN** the identity context SHALL be included in the system prompt
- **AND** the context SHALL appear before the cursor context section
- **AND** the function SHALL NOT generate identity prompts (read-only access)

#### Scenario: Prediction without identity
- **WHEN** `generate-suggestion` Edge Function is processing a prediction request
- **AND** `user_identity_enabled` is false OR `user_identity_prompt` is null
- **THEN** the prediction SHALL use the standard prompt without identity context


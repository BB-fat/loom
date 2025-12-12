-- Add user identity fields to user_profiles table
-- This migration supports the "Add User Identity" feature for industry-specific predictions

-- Add user_identity column: stores the user's professional identity (max 10 chars)
ALTER TABLE user_profiles
ADD COLUMN IF NOT EXISTS user_identity TEXT DEFAULT NULL;

-- Add user_identity_enabled column: toggle for identity-based prediction enhancement
ALTER TABLE user_profiles
ADD COLUMN IF NOT EXISTS user_identity_enabled BOOLEAN DEFAULT FALSE;

-- Add user_identity_prompt column: cached generated identity context prompt
ALTER TABLE user_profiles
ADD COLUMN IF NOT EXISTS user_identity_prompt TEXT DEFAULT NULL;

-- Add comment for documentation
COMMENT ON COLUMN user_profiles.user_identity IS 'User professional identity or role (e.g., 会计师, 程序员) for industry-specific predictions';
COMMENT ON COLUMN user_profiles.user_identity_enabled IS 'Feature toggle for identity-based prediction enhancement';
COMMENT ON COLUMN user_profiles.user_identity_prompt IS 'Cached generated prompt context based on user identity (limit 200 tokens)';

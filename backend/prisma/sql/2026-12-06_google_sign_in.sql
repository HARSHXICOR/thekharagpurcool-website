-- Sign in with Google: store the Google account ID ("sub") on users.
-- Safe to run more than once.
ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub VARCHAR(255);
CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub_key ON users (google_sub);

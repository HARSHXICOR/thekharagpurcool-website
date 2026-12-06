-- Meta data deletion: request log, and the Facebook user ID that connected a Page.
-- Safe to run more than once.
ALTER TABLE public.instagram_accounts ADD COLUMN IF NOT EXISTS facebook_user_id VARCHAR(64);

CREATE TABLE IF NOT EXISTS public.data_deletion_requests (
  id                UUID PRIMARY KEY,
  confirmation_code VARCHAR(32) NOT NULL,
  platform          VARCHAR(20) NOT NULL,
  kind              VARCHAR(20) NOT NULL,
  platform_user_id  VARCHAR(64) NOT NULL,
  status            VARCHAR(20) NOT NULL DEFAULT 'received',
  accounts_affected INTEGER NOT NULL DEFAULT 0,
  requested_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS data_deletion_requests_confirmation_code_key ON public.data_deletion_requests (confirmation_code);
CREATE INDEX IF NOT EXISTS data_deletion_requests_platform_platform_user_id_idx ON public.data_deletion_requests (platform, platform_user_id);

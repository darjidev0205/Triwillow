-- ============================================================================
-- Triwiilow Platform — Migration 0008: Fix Intern Activation & Password Recovery
-- Non-destructive, idempotent PostgreSQL / Supabase Migration
-- ============================================================================

-- 1. Extend account_invitations cleanly for activation & password_reset flows
ALTER TABLE public.account_invitations
  ALTER COLUMN intern_id DROP NOT NULL;

ALTER TABLE public.account_invitations
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ;

ALTER TABLE public.account_invitations
  DROP CONSTRAINT IF EXISTS account_invitations_purpose_check;

ALTER TABLE public.account_invitations
  ADD CONSTRAINT account_invitations_purpose_check
  CHECK (purpose IN ('activation', 'intern_activation', 'password_reset'));

CREATE INDEX IF NOT EXISTS idx_account_invitations_token_hash
  ON public.account_invitations(token_hash);

CREATE INDEX IF NOT EXISTS idx_account_invitations_intern_purpose
  ON public.account_invitations(authorized_intern_id, purpose, created_at DESC);

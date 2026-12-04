-- ============================================================================
-- Triwiilow / Tetravilo — Migration 0003: OTP Verifications Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.otp_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel TEXT NOT NULL CHECK (channel IN ('email', 'sms')),
  target TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('register', 'login', 'reset')),
  otp_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5,
  expires_at TIMESTAMPTZ NOT NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_otp_target_purpose
  ON public.otp_verifications(target, purpose, created_at DESC);

ALTER TABLE public.otp_verifications ENABLE ROW LEVEL SECURITY;
-- Intentionally no public RLS policies: OTP rows are accessed strictly server-side via Service Role.

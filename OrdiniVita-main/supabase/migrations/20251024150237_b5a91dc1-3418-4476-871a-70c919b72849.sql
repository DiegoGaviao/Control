-- Add per-therapist Mercado Pago and PIX config
ALTER TABLE public.therapists
  ADD COLUMN IF NOT EXISTS mp_access_token text,
  ADD COLUMN IF NOT EXISTS mp_webhook_secret text,
  ADD COLUMN IF NOT EXISTS pix_key text,
  ADD COLUMN IF NOT EXISTS mp_sandbox boolean NOT NULL DEFAULT true;

-- Index for fast webhook secret lookup
CREATE INDEX IF NOT EXISTS idx_therapists_mp_webhook_secret ON public.therapists (mp_webhook_secret);

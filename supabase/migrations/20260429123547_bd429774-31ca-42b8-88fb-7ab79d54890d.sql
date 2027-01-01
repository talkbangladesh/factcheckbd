-- Cache table for AI fact-check responses
CREATE TABLE IF NOT EXISTS public.fact_check_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_hash text NOT NULL UNIQUE,
  claim text NOT NULL,
  response jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fact_check_cache_hash ON public.fact_check_cache(claim_hash);
CREATE INDEX IF NOT EXISTS idx_fact_check_cache_created ON public.fact_check_cache(created_at DESC);

ALTER TABLE public.fact_check_cache ENABLE ROW LEVEL SECURITY;

-- Only service role (edge functions) reads/writes — no public policies needed.
-- Admins can view via dashboard if desired:
CREATE POLICY "Admins view cache"
ON public.fact_check_cache FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Index on fact_checks.claim for duplicate detection
CREATE INDEX IF NOT EXISTS idx_fact_checks_claim ON public.fact_checks(claim);
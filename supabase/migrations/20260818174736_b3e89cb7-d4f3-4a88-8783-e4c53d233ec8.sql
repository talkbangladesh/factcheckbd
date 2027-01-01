ALTER TABLE public.fact_checks
  ADD COLUMN IF NOT EXISTS what_claim_says text,
  ADD COLUMN IF NOT EXISTS what_we_found text,
  ADD COLUMN IF NOT EXISTS evidence_reasoning text,
  ADD COLUMN IF NOT EXISTS why_this_verdict text,
  ADD COLUMN IF NOT EXISTS important_context text;
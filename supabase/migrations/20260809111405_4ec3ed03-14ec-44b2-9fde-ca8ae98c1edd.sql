ALTER TABLE public.forensic_scan_cases
  ADD COLUMN IF NOT EXISTS file_hash text,
  ADD COLUMN IF NOT EXISTS user_context text,
  ADD COLUMN IF NOT EXISTS verification_goal text,
  ADD COLUMN IF NOT EXISTS integrity_score integer,
  ADD COLUMN IF NOT EXISTS analysis_status text NOT NULL DEFAULT 'completed',
  ADD COLUMN IF NOT EXISTS provider text,
  ADD COLUMN IF NOT EXISTS model text,
  ADD COLUMN IF NOT EXISTS model_version text,
  ADD COLUMN IF NOT EXISTS provider_response_id text,
  ADD COLUMN IF NOT EXISTS analysis_timestamp timestamptz,
  ADD COLUMN IF NOT EXISTS reviewer_verdict text;

CREATE INDEX IF NOT EXISTS forensic_scan_cases_file_hash_idx ON public.forensic_scan_cases (file_hash);
CREATE INDEX IF NOT EXISTS forensic_scan_cases_user_idx ON public.forensic_scan_cases (user_id, created_at DESC);
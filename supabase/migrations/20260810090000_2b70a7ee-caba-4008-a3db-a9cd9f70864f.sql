-- =============== image_fact_checks ===============
CREATE TABLE public.image_fact_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id text NOT NULL UNIQUE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  fact_check_id uuid REFERENCES public.fact_checks(id) ON DELETE SET NULL,

  image_path text,
  image_url text,
  thumbnail_url text,
  image_hash text,
  perceptual_hash text,
  file_name text,
  file_size integer,
  mime_type text,
  image_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,

  user_context text,
  ocr_text text,
  ocr_language text,
  ocr_entities jsonb NOT NULL DEFAULT '{}'::jsonb,

  extracted_claim text,
  secondary_claims jsonb NOT NULL DEFAULT '[]'::jsonb,
  claim_type text,
  claim_date text,
  claim_location text,

  image_analysis jsonb NOT NULL DEFAULT '{}'::jsonb,
  source_analysis jsonb NOT NULL DEFAULT '{}'::jsonb,
  db_matches jsonb NOT NULL DEFAULT '[]'::jsonb,

  ai_verdict text,
  confidence integer NOT NULL DEFAULT 0,
  reasoning_summary text,
  evidence_count integer NOT NULL DEFAULT 0,

  draft_title text,
  draft_summary text,
  draft_body text,
  draft_category text,
  draft_tags text[] NOT NULL DEFAULT '{}'::text[],
  seo_title text,
  meta_description text,
  social_copy text,

  analysis_status text NOT NULL DEFAULT 'completed',
  status text NOT NULL DEFAULT 'pending_review',
  reviewer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewer_notes text,
  reviewed_at timestamptz,
  published_at timestamptz,

  provider text,
  model text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_ifc_status ON public.image_fact_checks(status, created_at DESC);
CREATE INDEX idx_ifc_hash ON public.image_fact_checks(image_hash);
CREATE INDEX idx_ifc_user ON public.image_fact_checks(user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.image_fact_checks TO authenticated;
GRANT ALL ON public.image_fact_checks TO service_role;

ALTER TABLE public.image_fact_checks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner or staff read image cases" ON public.image_fact_checks
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'editor'));

CREATE POLICY "Users create own image cases" ON public.image_fact_checks
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE POLICY "Staff update image cases" ON public.image_fact_checks
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'editor'))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'editor'));

CREATE POLICY "Owner or admin delete image cases" ON public.image_fact_checks
  FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE TRIGGER trg_ifc_updated_at BEFORE UPDATE ON public.image_fact_checks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- =============== image_evidence ===============
CREATE TABLE public.image_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  image_fact_check_id uuid NOT NULL REFERENCES public.image_fact_checks(id) ON DELETE CASCADE,
  source_url text NOT NULL,
  source_title text,
  source_type text,
  published_at text,
  supports_claim boolean NOT NULL DEFAULT false,
  contradicts_claim boolean NOT NULL DEFAULT false,
  relevance_score integer NOT NULL DEFAULT 0,
  summary text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_ie_case ON public.image_evidence(image_fact_check_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.image_evidence TO authenticated;
GRANT ALL ON public.image_evidence TO service_role;

ALTER TABLE public.image_evidence ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Read evidence of visible cases" ON public.image_evidence
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.image_fact_checks c
    WHERE c.id = image_fact_check_id
      AND (c.user_id = auth.uid() OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'editor'))
  ));

CREATE POLICY "Staff manage evidence" ON public.image_evidence
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'editor'))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'editor'));

-- =============== fact_check_audit_logs ===============
CREATE TABLE public.fact_check_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fact_check_id uuid REFERENCES public.fact_checks(id) ON DELETE SET NULL,
  image_fact_check_id uuid REFERENCES public.image_fact_checks(id) ON DELETE CASCADE,
  action text NOT NULL,
  actor uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_fcal_image_case ON public.fact_check_audit_logs(image_fact_check_id, created_at DESC);

GRANT SELECT, INSERT ON public.fact_check_audit_logs TO authenticated;
GRANT ALL ON public.fact_check_audit_logs TO service_role;

ALTER TABLE public.fact_check_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff or owner read audit logs" ON public.fact_check_audit_logs
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'editor')
    OR EXISTS (SELECT 1 FROM public.image_fact_checks c WHERE c.id = image_fact_check_id AND c.user_id = auth.uid())
  );

CREATE POLICY "Signed in users write audit logs" ON public.fact_check_audit_logs
  FOR INSERT TO authenticated WITH CHECK (actor = auth.uid() OR actor IS NULL);
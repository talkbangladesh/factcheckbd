CREATE TABLE public.forensic_scan_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id text NOT NULL UNIQUE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  image_url text,
  image_path text,
  file_name text,
  file_size integer,
  claim text,
  ai_probability integer,
  authentic_probability integer,
  manipulation_probability integer,
  confidence_level text,
  verdict text,
  technical_findings jsonb NOT NULL DEFAULT '[]'::jsonb,
  ai_explanation text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewer_notes text
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.forensic_scan_cases TO authenticated;
GRANT ALL ON public.forensic_scan_cases TO service_role;

ALTER TABLE public.forensic_scan_cases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner or staff can read forensic cases"
ON public.forensic_scan_cases FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'editor'));

CREATE POLICY "Staff update forensic cases"
ON public.forensic_scan_cases FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'editor'))
WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'editor'));

CREATE POLICY "Owner or admin delete forensic cases"
ON public.forensic_scan_cases FOR DELETE TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE INDEX idx_forensic_cases_created_at ON public.forensic_scan_cases (created_at DESC);
CREATE INDEX idx_forensic_cases_status ON public.forensic_scan_cases (status);

-- Storage: allow uploads into the forensic/ prefix of the private media bucket
CREATE POLICY "Anyone can upload forensic evidence"
ON storage.objects FOR INSERT TO anon, authenticated
WITH CHECK (bucket_id = 'fact-check-media' AND (storage.foldername(name))[1] = 'forensic');

CREATE POLICY "Staff read forensic evidence"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'fact-check-media' AND (storage.foldername(name))[1] = 'forensic'
       AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'editor')));

CREATE POLICY "Staff delete forensic evidence"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'fact-check-media' AND (storage.foldername(name))[1] = 'forensic'
       AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'editor')));
CREATE TYPE public.review_request_status AS ENUM ('PENDING','IN_REVIEW','RESOLVED','DISMISSED');

CREATE TABLE public.review_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fact_check_id uuid NOT NULL REFERENCES public.fact_checks(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  user_reason text NOT NULL,
  proof_links text[] NOT NULL DEFAULT '{}',
  user_email text,
  status public.review_request_status NOT NULL DEFAULT 'PENDING',
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_review_requests_status ON public.review_requests(status, created_at DESC);
CREATE INDEX idx_review_requests_fact_check ON public.review_requests(fact_check_id);

GRANT INSERT ON public.review_requests TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.review_requests TO authenticated;
GRANT ALL ON public.review_requests TO service_role;

ALTER TABLE public.review_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit a review request"
  ON public.review_requests FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Admins and editors can read review requests"
  ON public.review_requests FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'editor'));

CREATE POLICY "Admins and editors can update review requests"
  ON public.review_requests FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'editor'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'editor'));

CREATE POLICY "Admins can delete review requests"
  ON public.review_requests FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_review_requests_updated_at
  BEFORE UPDATE ON public.review_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
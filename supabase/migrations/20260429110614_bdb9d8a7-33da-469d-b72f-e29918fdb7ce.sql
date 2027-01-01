
-- Lock down SECURITY DEFINER functions: revoke from public/authenticated/anon
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at() FROM PUBLIC, anon, authenticated;

-- has_role must remain callable by RLS (authenticated, anon for public reads via policies)
-- but explicitly limit
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, anon;

-- Set search_path on update_updated_at (was missing)
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- Tighten the "anyone submits claim" policy with a length sanity check
DROP POLICY IF EXISTS "Anyone submits claim" ON public.claim_submissions;
CREATE POLICY "Anyone submits claim"
ON public.claim_submissions
FOR INSERT
WITH CHECK (
  length(claim) BETWEEN 5 AND 5000
  AND (contact_email IS NULL OR length(contact_email) <= 320)
  AND (source_url IS NULL OR length(source_url) <= 2000)
);

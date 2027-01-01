REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.fact_checks FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.media FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.profiles FROM anon;
REVOKE ALL ON public.user_roles FROM anon;
REVOKE ALL ON public.import_runs FROM anon;
REVOKE SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.claim_submissions FROM anon;

GRANT SELECT ON public.fact_checks TO anon;
GRANT SELECT ON public.media TO anon;
GRANT SELECT ON public.profiles TO anon;
GRANT INSERT ON public.claim_submissions TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.fact_checks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.claim_submissions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.import_runs TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;

GRANT ALL ON public.fact_checks TO service_role;
GRANT ALL ON public.media TO service_role;
GRANT ALL ON public.profiles TO service_role;
GRANT ALL ON public.claim_submissions TO service_role;
GRANT ALL ON public.import_runs TO service_role;
GRANT ALL ON public.user_roles TO service_role;
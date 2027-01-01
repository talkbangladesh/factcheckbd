GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.slugify(text) TO anon, authenticated;

GRANT SELECT ON public.fact_checks TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fact_checks TO authenticated;
GRANT ALL ON public.fact_checks TO service_role;

GRANT SELECT ON public.media TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media TO authenticated;
GRANT ALL ON public.media TO service_role;

GRANT SELECT ON public.profiles TO anon;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

GRANT INSERT ON public.claim_submissions TO anon, authenticated;
GRANT SELECT, UPDATE ON public.claim_submissions TO authenticated;
GRANT ALL ON public.claim_submissions TO service_role;

GRANT SELECT ON public.fact_check_cache TO authenticated;
GRANT ALL ON public.fact_check_cache TO service_role;

ALTER TABLE public.fact_checks REPLICA IDENTITY FULL;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'fact_checks'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.fact_checks;
  END IF;
END $$;
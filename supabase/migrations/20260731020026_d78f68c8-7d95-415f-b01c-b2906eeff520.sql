ALTER TABLE public.fact_checks ALTER COLUMN slug SET DEFAULT '';

REVOKE EXECUTE ON FUNCTION public.slugify(text) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.ensure_fact_check_slug() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at() FROM anon, authenticated;
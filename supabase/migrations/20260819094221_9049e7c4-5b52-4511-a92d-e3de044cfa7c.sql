REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.update_updated_at() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.ensure_fact_check_slug() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.fact_checks_search_tsv_update() FROM anon, authenticated, public;
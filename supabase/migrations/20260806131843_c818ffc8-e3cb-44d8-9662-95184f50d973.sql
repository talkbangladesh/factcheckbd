ALTER TABLE public.fact_checks ADD COLUMN IF NOT EXISTS search_tsv tsvector;

CREATE OR REPLACE FUNCTION public.fact_checks_search_tsv_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.search_tsv := to_tsvector('simple',
    coalesce(NEW.title,'') || ' ' ||
    coalesce(NEW.claim,'') || ' ' ||
    coalesce(NEW.summary,'') || ' ' ||
    coalesce(NEW.category,'') || ' ' ||
    coalesce(NEW.keywords,'') || ' ' ||
    coalesce(NEW.author_name,'') || ' ' ||
    coalesce(array_to_string(NEW.tags, ' '),'')
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_fact_checks_search_tsv ON public.fact_checks;
CREATE TRIGGER trg_fact_checks_search_tsv
BEFORE INSERT OR UPDATE ON public.fact_checks
FOR EACH ROW EXECUTE FUNCTION public.fact_checks_search_tsv_update();

UPDATE public.fact_checks SET title = title;

CREATE INDEX IF NOT EXISTS fact_checks_search_tsv_idx ON public.fact_checks USING GIN (search_tsv);
CREATE INDEX IF NOT EXISTS fact_checks_published_created_idx ON public.fact_checks (published, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS fact_checks_title_trgm_idx ON public.fact_checks (lower(title));

ALTER TABLE public.import_runs ADD COLUMN IF NOT EXISTS file_hash text;
CREATE INDEX IF NOT EXISTS import_runs_file_hash_idx ON public.import_runs (file_hash);
-- 1. Extend fact_checks
ALTER TABLE public.fact_checks
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS keywords text,
  ADD COLUMN IF NOT EXISTS author_name text,
  ADD COLUMN IF NOT EXISTS body text,
  ADD COLUMN IF NOT EXISTS gallery jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS featured boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS views integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS scheduled_at timestamptz,
  ADD COLUMN IF NOT EXISTS seo_title text,
  ADD COLUMN IF NOT EXISTS meta_description text;

-- 2. Slug generator
CREATE OR REPLACE FUNCTION public.slugify(_txt text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT COALESCE(
    NULLIF(
      trim(both '-' from regexp_replace(lower(COALESCE(_txt,'')), '[^a-z0-9\u0980-\u09FF]+', '-', 'g')),
      ''),
    'fact-check');
$$;

CREATE OR REPLACE FUNCTION public.ensure_fact_check_slug()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE base text; candidate text; n int := 1;
BEGIN
  IF NEW.slug IS NULL OR btrim(NEW.slug) = '' THEN
    base := public.slugify(NEW.title);
  ELSE
    base := public.slugify(NEW.slug);
  END IF;
  base := left(base, 120);
  candidate := base;
  WHILE EXISTS (SELECT 1 FROM public.fact_checks f WHERE f.slug = candidate AND f.id <> NEW.id) LOOP
    n := n + 1;
    candidate := base || '-' || n;
  END LOOP;
  NEW.slug := candidate;
  RETURN NEW;
END;
$$;

-- 3. Backfill existing rows
DO $$
DECLARE r record; base text; candidate text; n int;
BEGIN
  FOR r IN SELECT id, title FROM public.fact_checks WHERE slug IS NULL OR btrim(slug) = '' LOOP
    base := left(public.slugify(r.title), 120);
    candidate := base; n := 1;
    WHILE EXISTS (SELECT 1 FROM public.fact_checks f WHERE f.slug = candidate) LOOP
      n := n + 1; candidate := base || '-' || n;
    END LOOP;
    UPDATE public.fact_checks SET slug = candidate WHERE id = r.id;
  END LOOP;
END $$;

ALTER TABLE public.fact_checks ALTER COLUMN slug SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS fact_checks_slug_key ON public.fact_checks (slug);

DROP TRIGGER IF EXISTS trg_fact_checks_slug ON public.fact_checks;
CREATE TRIGGER trg_fact_checks_slug
BEFORE INSERT OR UPDATE OF title, slug ON public.fact_checks
FOR EACH ROW EXECUTE FUNCTION public.ensure_fact_check_slug();

DROP TRIGGER IF EXISTS trg_fact_checks_updated_at ON public.fact_checks;
CREATE TRIGGER trg_fact_checks_updated_at
BEFORE UPDATE ON public.fact_checks
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- 4. Indexes for listings + search
CREATE INDEX IF NOT EXISTS fact_checks_published_created_idx ON public.fact_checks (published, created_at DESC);
CREATE INDEX IF NOT EXISTS fact_checks_category_idx ON public.fact_checks (category);
CREATE INDEX IF NOT EXISTS fact_checks_verdict_idx ON public.fact_checks (verdict);
CREATE INDEX IF NOT EXISTS fact_checks_language_idx ON public.fact_checks (language);
CREATE INDEX IF NOT EXISTS fact_checks_featured_idx ON public.fact_checks (featured) WHERE featured;
CREATE INDEX IF NOT EXISTS fact_checks_search_idx ON public.fact_checks
  USING gin (to_tsvector('simple'::regconfig,
    coalesce(title,'') || ' ' || coalesce(claim,'') || ' ' || coalesce(summary,'') || ' ' ||
    coalesce(category,'') || ' ' || coalesce(keywords,'') || ' ' || coalesce(author_name,'')));
CREATE INDEX IF NOT EXISTS fact_checks_tags_idx ON public.fact_checks USING gin (tags);

-- 5. Media library
CREATE TABLE IF NOT EXISTS public.media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  path text NOT NULL UNIQUE,
  url text NOT NULL,
  filename text NOT NULL,
  mime_type text,
  size_bytes integer,
  width integer,
  height integer,
  alt_text text,
  uploaded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.media TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media TO authenticated;
GRANT ALL ON public.media TO service_role;

ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Media viewable by everyone" ON public.media
  FOR SELECT USING (true);
CREATE POLICY "Staff insert media" ON public.media
  FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));
CREATE POLICY "Staff update media" ON public.media
  FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));
CREATE POLICY "Staff delete media" ON public.media
  FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE TRIGGER trg_media_updated_at
BEFORE UPDATE ON public.media
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
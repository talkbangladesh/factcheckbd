ALTER TABLE public.fact_checks REPLICA IDENTITY FULL;
ALTER TABLE public.media REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'fact_checks'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.fact_checks;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'media'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.media;
  END IF;
END $$;
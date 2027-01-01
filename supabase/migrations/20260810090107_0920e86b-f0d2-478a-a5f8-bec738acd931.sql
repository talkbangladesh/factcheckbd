CREATE POLICY "Anyone can upload image fact-check cases" ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'fact-check-media' AND (storage.foldername(name))[1] = 'image-cases');

CREATE POLICY "Staff delete image case uploads" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'fact-check-media' AND (storage.foldername(name))[1] = 'image-cases'
    AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'editor')));
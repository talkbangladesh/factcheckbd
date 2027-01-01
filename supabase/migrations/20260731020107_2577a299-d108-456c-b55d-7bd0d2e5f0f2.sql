CREATE POLICY "Public read fact-check media" ON storage.objects
  FOR SELECT USING (bucket_id = 'fact-check-media');

CREATE POLICY "Staff upload fact-check media" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'fact-check-media'
    AND (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'editor'::app_role)));

CREATE POLICY "Staff update fact-check media" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'fact-check-media'
    AND (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'editor'::app_role)));

CREATE POLICY "Staff delete fact-check media" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'fact-check-media'
    AND (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'editor'::app_role)));
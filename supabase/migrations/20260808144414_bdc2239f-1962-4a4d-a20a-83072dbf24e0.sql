CREATE POLICY "Users create own forensic cases"
ON public.forensic_scan_cases FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());
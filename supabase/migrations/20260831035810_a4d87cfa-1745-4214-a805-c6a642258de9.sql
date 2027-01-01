CREATE TABLE public.whatsapp_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  wa_message_id text,
  from_number text NOT NULL,
  profile_name text,
  claim text NOT NULL,
  message_type text NOT NULL DEFAULT 'text',
  verdict text,
  confidence integer,
  summary text,
  sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'received',
  error_message text,
  fact_check_id uuid REFERENCES public.fact_checks(id) ON DELETE SET NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX whatsapp_requests_wa_message_id_key ON public.whatsapp_requests (wa_message_id) WHERE wa_message_id IS NOT NULL;
CREATE INDEX whatsapp_requests_created_at_idx ON public.whatsapp_requests (created_at DESC);

GRANT SELECT ON public.whatsapp_requests TO authenticated;
GRANT ALL ON public.whatsapp_requests TO service_role;

ALTER TABLE public.whatsapp_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view whatsapp requests"
ON public.whatsapp_requests FOR SELECT TO authenticated
USING (public.is_admin());

CREATE TRIGGER trg_whatsapp_requests_updated_at
BEFORE UPDATE ON public.whatsapp_requests
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
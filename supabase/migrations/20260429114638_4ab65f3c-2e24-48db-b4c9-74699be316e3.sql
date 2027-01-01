
-- Update handle_new_user to assign admin role for designated emails
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  assigned_role public.app_role;
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'avatar_url'
  );

  IF NEW.email IN (
    'md.nafiul.ahmad.rafi@gmail.com',
    'rafi011022@gmail.com',
    'talknagorikbd@gmail.com'
  ) THEN
    assigned_role := 'admin';
  ELSE
    assigned_role := 'user';
  END IF;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, assigned_role);
  RETURN NEW;
END;
$function$;

-- Backfill admin role for existing users with those emails
INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'admin'::public.app_role
FROM auth.users u
WHERE u.email IN (
  'md.nafiul.ahmad.rafi@gmail.com',
  'rafi011022@gmail.com',
  'talknagorikbd@gmail.com'
)
ON CONFLICT (user_id, role) DO NOTHING;

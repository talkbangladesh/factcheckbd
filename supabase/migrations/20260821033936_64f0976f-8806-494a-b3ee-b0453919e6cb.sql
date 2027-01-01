create type public.volunteer_status as enum ('pending', 'reviewing', 'approved', 'declined');

create table public.volunteer_applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text,
  location text,
  expertise text[] not null default '{}',
  other_expertise text,
  motivation text not null,
  portfolio_url text,
  status public.volunteer_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.volunteer_applications is 'Volunteer and community participation applications for FactCheckBD.';

GRANT SELECT, INSERT, UPDATE, DELETE ON public.volunteer_applications TO authenticated;
GRANT ALL ON public.volunteer_applications TO service_role;
GRANT INSERT ON public.volunteer_applications TO anon;

alter table public.volunteer_applications enable row level security;

create policy "Anyone can submit a volunteer application"
  on public.volunteer_applications
  for insert
  to anon, authenticated
  with check (true);

create policy "Admins can manage volunteer applications"
  on public.volunteer_applications
  for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create trigger update_volunteer_applications_updated_at
  before update on public.volunteer_applications
  for each row execute function public.update_updated_at();
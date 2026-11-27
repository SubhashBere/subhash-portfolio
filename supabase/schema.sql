create table if not exists public.portfolio_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  category text not null check (char_length(category) between 1 and 80),
  summary text not null check (char_length(summary) between 1 and 500),
  highlights text[] not null default '{}',
  tags text[] not null default '{}',
  link_url text,
  image_url text,
  sort_order integer not null default 0 check (sort_order >= 0),
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(),
  role text not null check (char_length(role) between 1 and 120),
  company text not null check (char_length(company) between 1 and 160),
  location text not null default '' check (char_length(location) <= 100),
  period text not null check (char_length(period) between 1 and 80),
  summary text not null check (char_length(summary) between 1 and 500),
  highlights text[] not null default '{}',
  sort_order integer not null default 0 check (sort_order >= 0),
  published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.portfolio_admins enable row level security;
alter table public.projects enable row level security;
alter table public.experiences enable row level security;

revoke all on public.portfolio_admins from anon, authenticated;
revoke all on public.projects from anon, authenticated;
revoke all on public.experiences from anon, authenticated;

grant select on public.portfolio_admins to authenticated;
grant select on public.projects, public.experiences to anon, authenticated;
grant insert, update, delete on public.projects, public.experiences to authenticated;

drop policy if exists "portfolio admins can read their own access row" on public.portfolio_admins;
create policy "portfolio admins can read their own access row"
  on public.portfolio_admins
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "public can read published projects" on public.projects;
create policy "public can read published projects"
  on public.projects
  for select
  to anon, authenticated
  using (published);

drop policy if exists "portfolio admins can manage projects" on public.projects;
create policy "portfolio admins can manage projects"
  on public.projects
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.portfolio_admins
      where user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.portfolio_admins
      where user_id = (select auth.uid())
    )
  );

drop policy if exists "public can read published experience" on public.experiences;
create policy "public can read published experience"
  on public.experiences
  for select
  to anon, authenticated
  using (published);

drop policy if exists "portfolio admins can manage experience" on public.experiences;
create policy "portfolio admins can manage experience"
  on public.experiences
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.portfolio_admins
      where user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.portfolio_admins
      where user_id = (select auth.uid())
    )
  );

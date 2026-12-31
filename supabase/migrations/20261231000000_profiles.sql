-- Batch 1: private profiles, public author names and a weekly workout goal.
-- Safe to run more than once. If you ever rerun the initial schema, run this again.
begin;

alter table public.profiles
  add column if not exists weekly_goal integer check (weekly_goal between 1 and 14);

-- The only profile fields other people can see.
create table if not exists public.public_profiles (
  id uuid primary key references public.profiles(id) on delete cascade,
  display_name text not null,
  avatar_url text
);

create or replace function public.sync_public_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.public_profiles (id, display_name, avatar_url)
  values (new.id, new.display_name, new.avatar_url)
  on conflict (id) do update
  set display_name = excluded.display_name, avatar_url = excluded.avatar_url;
  return new;
end;
$$;

drop trigger if exists sync_public_profile on public.profiles;
create trigger sync_public_profile
after insert or update of display_name, avatar_url on public.profiles
for each row execute function public.sync_public_profile();

insert into public.public_profiles (id, display_name, avatar_url)
select id, display_name, avatar_url from public.profiles
on conflict (id) do update
set display_name = excluded.display_name, avatar_url = excluded.avatar_url;

alter table public.public_profiles enable row level security;
revoke all on public.public_profiles from anon, authenticated;
grant select on public.public_profiles to anon, authenticated;
grant all on public.public_profiles to service_role;

drop policy if exists public_profiles_members on public.public_profiles;
create policy public_profiles_members on public.public_profiles
for select to authenticated using (true);

-- Signed-out visitors only see people who have a published blog post.
drop policy if exists public_profiles_authors on public.public_profiles;
create policy public_profiles_authors on public.public_profiles
for select to anon using (
  exists (
    select 1 from public.blog_posts b
    where b.author_id = public_profiles.id and b.status = 'published'
  )
);

-- Lets the API return a post together with its author: select=*,author(...)
create or replace function public.author(public.forum_posts)
returns setof public.public_profiles language sql stable rows 1 as $$
  select * from public.public_profiles where id = $1.author_id
$$;
create or replace function public.author(public.blog_posts)
returns setof public.public_profiles language sql stable rows 1 as $$
  select * from public.public_profiles where id = $1.author_id
$$;
grant execute on function public.author(public.forum_posts), public.author(public.blog_posts)
to anon, authenticated, service_role;

-- Goals, budgets and the rest are now private.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
using (id = auth.uid() or public.is_moderator_or_admin());

notify pgrst, 'reload schema';
commit;

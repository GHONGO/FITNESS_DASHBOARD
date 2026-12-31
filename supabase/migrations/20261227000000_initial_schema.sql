-- ForgeFit: full database setup for the Supabase SQL Editor.
-- Runs as one transaction: if any statement fails, nothing is changed.
-- Note: it drops and recreates ALL policies in the public schema.

begin;

create extension if not exists pgcrypto;

do $$
begin
  create type app_role as enum ('member', 'coach', 'moderator', 'admin');
exception
  when duplicate_object then null;
end;
$$;
do $$
begin
  create type workout_category as enum ('Strength', 'Cardio', 'Mobility', 'Recovery');
exception
  when duplicate_object then null;
end;
$$;
do $$
begin
  create type meal_type as enum ('Breakfast', 'Lunch', 'Dinner', 'Snack', 'Custom');
exception
  when duplicate_object then null;
end;
$$;
do $$
begin
  create type media_status as enum ('uploading', 'ready', 'failed');
exception
  when duplicate_object then null;
end;
$$;
do $$
begin
  create type post_status as enum ('draft', 'published', 'archived', 'removed');
exception
  when duplicate_object then null;
end;
$$;
do $$
begin
  create type job_status as enum ('queued', 'running', 'completed', 'failed');
exception
  when duplicate_object then null;
end;
$$;
do $$
begin
  create type relationship_status as enum ('pending', 'active', 'ended');
exception
  when duplicate_object then null;
end;
$$;

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'ForgeFit member',
  avatar_url text,
  role app_role not null default 'member',
  goal text,
  equipment text[] not null default '{}',
  weekly_availability_hours integer check (weekly_availability_hours between 0 and 168),
  budget_per_week numeric(10,2) check (budget_per_week >= 0),
  onboarding_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists coach_clients (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references profiles(id) on delete cascade,
  client_id uuid not null references profiles(id) on delete cascade,
  status relationship_status not null default 'pending',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(coach_id, client_id)
);

create table if not exists workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  category workout_category not null default 'Strength',
  duration_minutes integer not null default 45 check (duration_minutes between 5 and 300),
  scheduled_for timestamptz,
  completed_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_session_id uuid not null references workout_sessions(id) on delete cascade,
  exercise_name text not null check (char_length(exercise_name) between 1 and 120),
  sets integer check (sets between 1 and 100),
  reps integer check (reps between 1 and 1000),
  weight_kg numeric(7,2) check (weight_kg >= 0),
  duration_seconds integer check (duration_seconds between 1 and 86400),
  rest_seconds integer check (rest_seconds between 0 and 3600),
  order_index integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists diet_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  daily_calories integer check (daily_calories between 0 and 10000),
  budget_per_week numeric(10,2) check (budget_per_week >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists diet_plan_meals (
  id uuid primary key default gen_random_uuid(),
  diet_plan_id uuid not null references diet_plans(id) on delete cascade,
  meal_name text not null,
  day_of_week smallint check (day_of_week between 0 and 6),
  meal_type meal_type not null default 'Custom',
  calories integer check (calories between 0 and 5000),
  protein_grams integer check (protein_grams between 0 and 500),
  ingredients text[] not null default '{}',
  order_index integer not null default 0
);

create table if not exists meal_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  meal_type meal_type not null default 'Custom',
  calories integer not null default 0 check (calories between 0 and 5000),
  protein_grams integer not null default 0 check (protein_grams between 0 and 500),
  carbs_grams integer check (carbs_grams between 0 and 1000),
  fat_grams integer check (fat_grams between 0 and 500),
  ingredients text[] not null default '{}',
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists media_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  storage_bucket text not null,
  object_path text not null,
  mime_type text not null,
  size_bytes integer not null check (size_bytes > 0),
  status media_status not null default 'uploading',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(storage_bucket, object_path)
);

create table if not exists recipes (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  slug text not null unique,
  description text,
  prep_time_minutes integer check (prep_time_minutes between 0 and 1440),
  servings integer check (servings between 1 and 100),
  status post_status not null default 'draft',
  cover_media_id uuid references media_assets(id),
  search_vector tsvector generated always as (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, ''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes(id) on delete cascade,
  name text not null,
  quantity numeric(10,2),
  unit text,
  order_index integer not null default 0
);

create table if not exists recipe_steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes(id) on delete cascade,
  instruction text not null,
  order_index integer not null default 0
);

create table if not exists forum_topics (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text,
  status post_status not null default 'published',
  created_at timestamptz not null default now()
);

create table if not exists forum_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles(id) on delete cascade,
  topic_id uuid references forum_topics(id),
  body text not null check (char_length(body) between 2 and 4000),
  status post_status not null default 'published',
  like_count integer not null default 0,
  media_asset_id uuid references media_assets(id),
  search_vector tsvector generated always as (to_tsvector('english', body)) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists forum_post_reactions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references forum_posts(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  reaction text not null check (reaction in ('like', 'helpful', 'fire')),
  created_at timestamptz not null default now(),
  unique(post_id, user_id, reaction)
);

create table if not exists blog_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 180),
  slug text not null unique,
  excerpt text check (char_length(excerpt) <= 400),
  body text not null check (char_length(body) between 10 and 30000),
  status post_status not null default 'draft',
  cover_media_id uuid references media_assets(id),
  published_at timestamptz,
  search_vector tsvector generated always as (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(excerpt, '') || ' ' || coalesce(body, ''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  action_url text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists background_jobs (
  id uuid primary key default gen_random_uuid(),
  job_type text not null,
  payload jsonb not null default '{}',
  status job_status not null default 'queued',
  attempts integer not null default 0,
  available_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}',
  ip_address inet,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists workout_sessions_user_scheduled_idx on workout_sessions(user_id, scheduled_for);
create index if not exists meal_logs_user_logged_idx on meal_logs(user_id, logged_at desc);
create index if not exists forum_posts_status_created_idx on forum_posts(status, created_at desc);
create index if not exists blog_posts_status_published_idx on blog_posts(status, published_at desc);
create index if not exists blog_posts_search_idx on blog_posts using gin(search_vector);
create index if not exists recipes_search_idx on recipes using gin(search_vector);
create index if not exists forum_posts_search_idx on forum_posts using gin(search_vector);
create index if not exists background_jobs_queue_idx on background_jobs(status, available_at);
create index if not exists audit_logs_actor_created_idx on audit_logs(actor_id, created_at desc);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'forum_posts'
  ) then
    execute 'alter publication supabase_realtime add table public.forum_posts';
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    execute 'alter publication supabase_realtime add table public.notifications';
  end if;
end;
$$;

create or replace function set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on profiles;
create trigger profiles_updated_at before update on profiles
for each row execute function set_updated_at();
drop trigger if exists coach_clients_updated_at on coach_clients;
create trigger coach_clients_updated_at before update on coach_clients
for each row execute function set_updated_at();
drop trigger if exists workout_sessions_updated_at on workout_sessions;
create trigger workout_sessions_updated_at before update on workout_sessions
for each row execute function set_updated_at();
drop trigger if exists diet_plans_updated_at on diet_plans;
create trigger diet_plans_updated_at before update on diet_plans
for each row execute function set_updated_at();
drop trigger if exists meal_logs_updated_at on meal_logs;
create trigger meal_logs_updated_at before update on meal_logs
for each row execute function set_updated_at();
drop trigger if exists media_assets_updated_at on media_assets;
create trigger media_assets_updated_at before update on media_assets
for each row execute function set_updated_at();
drop trigger if exists recipes_updated_at on recipes;
create trigger recipes_updated_at before update on recipes
for each row execute function set_updated_at();
drop trigger if exists forum_posts_updated_at on forum_posts;
create trigger forum_posts_updated_at before update on forum_posts
for each row execute function set_updated_at();
drop trigger if exists blog_posts_updated_at on blog_posts;
create trigger blog_posts_updated_at before update on blog_posts
for each row execute function set_updated_at();
drop trigger if exists background_jobs_updated_at on background_jobs;
create trigger background_jobs_updated_at before update on background_jobs
for each row execute function set_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_moderator_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role in ('moderator', 'admin')
  );
$$;

create or replace function public.is_coach_for(client uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from coach_clients
    where coach_id = auth.uid()
      and client_id = client
      and status = 'active'
  );
$$;

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and not is_admin()
     and auth.role() <> 'service_role'
  then
    raise exception 'Role changes require an administrator';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role on profiles;
create trigger protect_profile_role before update on profiles
for each row execute function protect_profile_role();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'display_name',
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      split_part(new.email, '@', 1),
      'ForgeFit member'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function handle_new_user();

create or replace function public.update_forum_like_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    update forum_posts
    set like_count = greatest(0, like_count - 1)
    where id = old.post_id and old.reaction = 'like';
    return old;
  end if;
  if new.reaction = 'like' then
    update forum_posts set like_count = like_count + 1 where id = new.post_id;
  end if;
  return new;
end;
$$;

drop trigger if exists update_forum_like_count on forum_post_reactions;
create trigger update_forum_like_count
after insert or delete on forum_post_reactions
for each row execute function update_forum_like_count();

do $$
declare
  policy_record record;
begin
  for policy_record in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
  loop
    execute format(
      'drop policy if exists %I on %I.%I',
      policy_record.policyname,
      policy_record.schemaname,
      policy_record.tablename
    );
  end loop;
end;
$$;

alter table profiles enable row level security;
alter table coach_clients enable row level security;
alter table workout_sessions enable row level security;
alter table workout_exercises enable row level security;
alter table diet_plans enable row level security;
alter table diet_plan_meals enable row level security;
alter table meal_logs enable row level security;
alter table media_assets enable row level security;
alter table recipes enable row level security;
alter table recipe_ingredients enable row level security;
alter table recipe_steps enable row level security;
alter table forum_topics enable row level security;
alter table forum_posts enable row level security;
alter table forum_post_reactions enable row level security;
alter table blog_posts enable row level security;
alter table notifications enable row level security;
alter table background_jobs enable row level security;
alter table audit_logs enable row level security;

create policy profiles_select on profiles for select to authenticated using (true);
create policy profiles_insert on profiles for insert to authenticated with check (id = auth.uid() and role = 'member');
create policy profiles_update on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy coach_clients_select on coach_clients for select to authenticated
using (coach_id = auth.uid() or client_id = auth.uid() or is_admin());

create policy workout_sessions_select on workout_sessions for select to authenticated
using (user_id = auth.uid() or is_coach_for(user_id) or is_admin());
create policy workout_sessions_insert on workout_sessions for insert to authenticated
with check (user_id = auth.uid());
create policy workout_sessions_update on workout_sessions for update to authenticated
using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid() or is_admin());
create policy workout_sessions_delete on workout_sessions for delete to authenticated
using (user_id = auth.uid() or is_admin());

create policy workout_exercises_select on workout_exercises for select to authenticated
using (exists (
  select 1 from workout_sessions w
  where w.id = workout_session_id
    and (w.user_id = auth.uid() or is_coach_for(w.user_id) or is_admin())
));
create policy workout_exercises_write on workout_exercises for all to authenticated
using (exists (
  select 1 from workout_sessions w
  where w.id = workout_session_id and w.user_id = auth.uid()
))
with check (exists (
  select 1 from workout_sessions w
  where w.id = workout_session_id and w.user_id = auth.uid()
));

create policy diet_plans_select on diet_plans for select to authenticated
using (user_id = auth.uid() or is_coach_for(user_id) or is_admin());
create policy diet_plans_write on diet_plans for all to authenticated
using (user_id = auth.uid() or is_admin())
with check (user_id = auth.uid() or is_admin());

create policy diet_plan_meals_select on diet_plan_meals for select to authenticated
using (exists (
  select 1 from diet_plans d
  where d.id = diet_plan_id
    and (d.user_id = auth.uid() or is_coach_for(d.user_id) or is_admin())
));
create policy diet_plan_meals_write on diet_plan_meals for all to authenticated
using (exists (
  select 1 from diet_plans d
  where d.id = diet_plan_id and (d.user_id = auth.uid() or is_admin())
))
with check (exists (
  select 1 from diet_plans d
  where d.id = diet_plan_id and (d.user_id = auth.uid() or is_admin())
));

create policy meal_logs_select on meal_logs for select to authenticated
using (user_id = auth.uid() or is_coach_for(user_id) or is_admin());
create policy meal_logs_write on meal_logs for all to authenticated
using (user_id = auth.uid() or is_admin())
with check (user_id = auth.uid() or is_admin());

create policy media_assets_select on media_assets for select to authenticated using (true);
create policy media_assets_insert on media_assets for insert to authenticated
with check (owner_id = auth.uid());
create policy media_assets_update on media_assets for update to authenticated
using (owner_id = auth.uid() or is_admin()) with check (owner_id = auth.uid() or is_admin());

create policy recipes_public_read on recipes for select to anon, authenticated
using (status = 'published');
create policy recipes_author_write on recipes for all to authenticated
using (author_id = auth.uid() or is_moderator_or_admin())
with check (author_id = auth.uid() or is_moderator_or_admin());

create policy recipe_ingredients_read on recipe_ingredients for select to anon, authenticated
using (exists (select 1 from recipes r where r.id = recipe_id and r.status = 'published'));
create policy recipe_ingredients_write on recipe_ingredients for all to authenticated
using (exists (
  select 1 from recipes r
  where r.id = recipe_id and (r.author_id = auth.uid() or is_moderator_or_admin())
))
with check (exists (
  select 1 from recipes r
  where r.id = recipe_id and (r.author_id = auth.uid() or is_moderator_or_admin())
));

create policy recipe_steps_read on recipe_steps for select to anon, authenticated
using (exists (select 1 from recipes r where r.id = recipe_id and r.status = 'published'));
create policy recipe_steps_write on recipe_steps for all to authenticated
using (exists (
  select 1 from recipes r
  where r.id = recipe_id and (r.author_id = auth.uid() or is_moderator_or_admin())
))
with check (exists (
  select 1 from recipes r
  where r.id = recipe_id and (r.author_id = auth.uid() or is_moderator_or_admin())
));

create policy forum_topics_read on forum_topics for select to anon, authenticated
using (status = 'published');
create policy forum_topics_moderate on forum_topics for all to authenticated
using (is_moderator_or_admin()) with check (is_moderator_or_admin());

create policy forum_posts_read on forum_posts for select to anon, authenticated
using (status = 'published');
create policy forum_posts_insert on forum_posts for insert to authenticated
with check (author_id = auth.uid());
create policy forum_posts_update on forum_posts for update to authenticated
using (author_id = auth.uid() or is_moderator_or_admin())
with check (author_id = auth.uid() or is_moderator_or_admin());
create policy forum_posts_delete on forum_posts for delete to authenticated
using (author_id = auth.uid() or is_moderator_or_admin());

create policy forum_reactions_read on forum_post_reactions for select to authenticated using (true);
create policy forum_reactions_insert on forum_post_reactions for insert to authenticated
with check (user_id = auth.uid());
create policy forum_reactions_delete on forum_post_reactions for delete to authenticated
using (user_id = auth.uid());

create policy blog_posts_read on blog_posts for select to anon, authenticated
using (status = 'published');
create policy blog_posts_author_write on blog_posts for all to authenticated
using (author_id = auth.uid() or is_moderator_or_admin())
with check (author_id = auth.uid() or is_moderator_or_admin());

create policy notifications_own on notifications for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy background_jobs_admin_read on background_jobs for select to authenticated
using (is_admin());

create policy audit_logs_admin_read on audit_logs for select to authenticated
using (is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('blog-media', 'blog-media', true, 10485760, array['image/jpeg','image/png','image/webp','image/gif']),
  ('forum-media', 'forum-media', true, 10485760, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists storage_object_insert on storage.objects;
create policy storage_object_insert on storage.objects for insert to authenticated
with check (
  bucket_id in ('avatars', 'blog-media', 'forum-media')
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists storage_object_select on storage.objects;
create policy storage_object_select on storage.objects for select to anon, authenticated
using (bucket_id in ('avatars', 'blog-media', 'forum-media'));

drop policy if exists storage_object_update on storage.objects;
create policy storage_object_update on storage.objects for update to authenticated
using (
  bucket_id in ('avatars', 'blog-media', 'forum-media')
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id in ('avatars', 'blog-media', 'forum-media')
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists storage_object_delete on storage.objects;
create policy storage_object_delete on storage.objects for delete to authenticated
using (
  bucket_id in ('avatars', 'blog-media', 'forum-media')
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Block authors from undoing moderation or editing like counts
create or replace function public.guard_moderation()
returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null and not is_moderator_or_admin()
     and old.status = 'removed' and new.status <> 'removed' then
    raise exception 'Only a moderator can restore removed content';
  end if;
  return new;
end;
$$;

create or replace function public.guard_like_count()
returns trigger language plpgsql set search_path = public as $$
begin
  -- depth 1 = a direct write; the reaction trigger writes at depth 2
  if auth.uid() is not null and pg_trigger_depth() = 1 then
    if tg_op = 'INSERT' then
      new.like_count = 0;
    else
      new.like_count = old.like_count;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_moderation on forum_posts;
create trigger guard_moderation before update on forum_posts
for each row execute function guard_moderation();
drop trigger if exists guard_moderation on blog_posts;
create trigger guard_moderation before update on blog_posts
for each row execute function guard_moderation();
drop trigger if exists guard_moderation on recipes;
create trigger guard_moderation before update on recipes
for each row execute function guard_moderation();
drop trigger if exists guard_like_count on forum_posts;
create trigger guard_like_count before insert or update on forum_posts
for each row execute function guard_like_count();

-- Profiles for accounts created before the signup trigger existed
insert into public.profiles (id, display_name)
select u.id, coalesce(
  u.raw_user_meta_data->>'display_name',
  u.raw_user_meta_data->>'full_name',
  u.raw_user_meta_data->>'name',
  split_part(u.email, '@', 1),
  'ForgeFit member')
from auth.users u
on conflict (id) do nothing;

-- Table access (row level security still decides which rows)
grant usage on schema public to anon, authenticated, service_role;

revoke all on
  profiles, coach_clients, workout_sessions, workout_exercises, diet_plans,
  diet_plan_meals, meal_logs, media_assets, recipes, recipe_ingredients,
  recipe_steps, forum_topics, forum_posts, forum_post_reactions, blog_posts,
  notifications, background_jobs, audit_logs
from anon, authenticated;

grant all on
  profiles, coach_clients, workout_sessions, workout_exercises, diet_plans,
  diet_plan_meals, meal_logs, media_assets, recipes, recipe_ingredients,
  recipe_steps, forum_topics, forum_posts, forum_post_reactions, blog_posts,
  notifications, background_jobs, audit_logs
to service_role;

-- anon needs SELECT on profiles for the blog's author join; RLS returns no rows
grant select on
  profiles, recipes, recipe_ingredients, recipe_steps, forum_topics,
  forum_posts, blog_posts
to anon;

grant select, insert, update, delete on
  profiles, workout_sessions, workout_exercises, diet_plans, diet_plan_meals,
  meal_logs, media_assets, recipes, recipe_ingredients, recipe_steps,
  forum_topics, forum_posts, forum_post_reactions, blog_posts, notifications
to authenticated;

grant select on coach_clients, background_jobs, audit_logs to authenticated;

grant execute on function
  public.is_admin(), public.is_moderator_or_admin(), public.is_coach_for(uuid)
to anon, authenticated, service_role;

notify pgrst, 'reload schema';

commit;

-- coach_client_rows should be 0 unless you added coaches yourself
select
  (select count(*) from pg_tables where schemaname = 'public' and rowsecurity) as tables_with_rls,
  (select count(*) from coach_clients) as coach_client_rows;

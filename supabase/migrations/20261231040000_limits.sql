-- Batch 8a: limits enforced by the database, even for direct API calls.
-- Safe to run more than once.
begin;

-- "not valid" leaves existing rows alone and checks every new or changed row.
do $$
declare
  rule record;
begin
  for rule in
    select * from (values
      ('profiles', 'profiles_name_length', 'char_length(display_name) between 1 and 120'),
      ('profiles', 'profiles_goal_length', 'char_length(goal) <= 200'),
      ('recipes', 'recipes_title_length', 'char_length(title) between 2 and 120'),
      ('recipes', 'recipes_description_length', 'char_length(description) <= 500'),
      ('recipe_ingredients', 'ingredient_name_length', 'char_length(name) between 1 and 200'),
      ('recipe_steps', 'step_length', 'char_length(instruction) between 1 and 1000'),
      ('workout_exercises', 'exercise_name_length', 'char_length(exercise_name) between 1 and 120'),
      ('diet_plan_meals', 'plan_meal_name_length', 'char_length(meal_name) between 1 and 120')
    ) as t(tbl, name, expression)
  loop
    if not exists (
      select 1 from pg_constraint
      where conname = rule.name and conrelid = ('public.' || rule.tbl)::regclass
    ) then
      execute format('alter table public.%I add constraint %I check (%s) not valid', rule.tbl, rule.name, rule.expression);
    end if;
  end loop;
end;
$$;

-- A post can only use an image its author uploaded.
create or replace function public.check_media_owner()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  asset uuid := (to_jsonb(new) ->> tg_argv[0])::uuid;
begin
  if tg_op = 'UPDATE' and asset is not distinct from (to_jsonb(old) ->> tg_argv[0])::uuid then
    return new;
  end if;
  if asset is not null and not exists (
    select 1 from media_assets where id = asset and owner_id = new.author_id
  ) then
    raise exception 'That image does not belong to the author';
  end if;
  return new;
end;
$$;

drop trigger if exists check_media_owner on public.forum_posts;
create trigger check_media_owner before insert or update on public.forum_posts
for each row execute function public.check_media_owner('media_asset_id');
drop trigger if exists check_media_owner on public.blog_posts;
create trigger check_media_owner before insert or update on public.blog_posts
for each row execute function public.check_media_owner('cover_media_id');
drop trigger if exists check_media_owner on public.recipes;
create trigger check_media_owner before insert or update on public.recipes
for each row execute function public.check_media_owner('cover_media_id');

-- A member's photo must come from their own folder in Supabase storage.
create or replace function public.check_avatar_url()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null
     and new.avatar_url is distinct from old.avatar_url
     and new.avatar_url is not null
     and new.avatar_url !~ ('^https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/avatars/' || new.id || '/') then
    raise exception 'Invalid photo address';
  end if;
  return new;
end;
$$;

drop trigger if exists check_avatar_url on public.profiles;
create trigger check_avatar_url before update on public.profiles
for each row execute function public.check_avatar_url();

-- No more than 20 new items a minute per member, per table.
create or replace function public.limit_posting()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  recent integer;
begin
  execute format('select count(*) from public.%I where author_id = $1 and created_at > now() - interval ''1 minute''', tg_table_name)
  into recent using new.author_id;
  if recent >= 20 then
    raise exception 'Too many posts. Please wait a minute.';
  end if;
  return new;
end;
$$;

drop trigger if exists limit_posting on public.forum_posts;
create trigger limit_posting before insert on public.forum_posts
for each row execute function public.limit_posting();
drop trigger if exists limit_posting on public.forum_replies;
create trigger limit_posting before insert on public.forum_replies
for each row execute function public.limit_posting();
drop trigger if exists limit_posting on public.blog_posts;
create trigger limit_posting before insert on public.blog_posts
for each row execute function public.limit_posting();
drop trigger if exists limit_posting on public.recipes;
create trigger limit_posting before insert on public.recipes
for each row execute function public.limit_posting();

commit;

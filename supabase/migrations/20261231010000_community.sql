-- Batch 4: forum replies and notifications. Safe to run more than once.
begin;

create table if not exists public.forum_replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.forum_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists forum_replies_post_idx on public.forum_replies(post_id, created_at);

alter table public.forum_replies enable row level security;
revoke all on public.forum_replies from anon, authenticated;
grant select, insert, delete on public.forum_replies to authenticated;
grant all on public.forum_replies to service_role;

drop policy if exists forum_replies_read on public.forum_replies;
create policy forum_replies_read on public.forum_replies for select to authenticated
using (exists (select 1 from public.forum_posts p where p.id = post_id and p.status = 'published'));

drop policy if exists forum_replies_insert on public.forum_replies;
create policy forum_replies_insert on public.forum_replies for insert to authenticated
with check (
  author_id = auth.uid()
  and exists (select 1 from public.forum_posts p where p.id = post_id and p.status = 'published')
);

drop policy if exists forum_replies_delete on public.forum_replies;
create policy forum_replies_delete on public.forum_replies for delete to authenticated
using (author_id = auth.uid() or public.is_moderator_or_admin());

create or replace function public.author(public.forum_replies)
returns setof public.public_profiles language sql stable rows 1 as $$
  select * from public.public_profiles where id = $1.author_id
$$;
grant execute on function public.author(public.forum_replies) to authenticated, service_role;

-- Tell the post's author about replies and likes (one unread like notice per post).
create or replace function public.notify_post_author()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  actor uuid;
  owner uuid;
  actor_name text;
  kind text;
  link text := '/dashboard/community/' || new.post_id;
begin
  if tg_table_name = 'forum_replies' then
    actor := new.author_id;
    kind := 'reply';
  else
    if new.reaction <> 'like' then return new; end if;
    actor := new.user_id;
    kind := 'like';
  end if;

  select author_id into owner from forum_posts where id = new.post_id;
  if owner is null or owner = actor then return new; end if;

  if kind = 'like' and exists (
    select 1 from notifications
    where user_id = owner and type = 'like' and action_url = link and read_at is null
  ) then
    return new;
  end if;

  select display_name into actor_name from public_profiles where id = actor;
  insert into notifications (user_id, type, title, action_url)
  values (
    owner, kind,
    coalesce(actor_name, 'A member')
      || case when kind = 'reply' then ' replied to your post' else ' liked your post' end,
    link
  );
  return new;
end;
$$;

drop trigger if exists notify_reply on public.forum_replies;
create trigger notify_reply after insert on public.forum_replies
for each row execute function public.notify_post_author();
drop trigger if exists notify_like on public.forum_post_reactions;
create trigger notify_like after insert on public.forum_post_reactions
for each row execute function public.notify_post_author();

notify pgrst, 'reload schema';
commit;

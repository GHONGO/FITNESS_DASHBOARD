-- Batch 7: private messages and blocking. Safe to run more than once.
begin;

create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (sender_id <> recipient_id)
);
create index if not exists direct_messages_sender_idx on public.direct_messages(sender_id, created_at desc);
create index if not exists direct_messages_recipient_idx on public.direct_messages(recipient_id, created_at desc);

create table if not exists public.message_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

-- Checks both directions, which the sender cannot read for themselves.
create or replace function public.messaging_blocked(other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from message_blocks
    where (blocker_id = other and blocked_id = auth.uid())
       or (blocker_id = auth.uid() and blocked_id = other)
  )
$$;
grant execute on function public.messaging_blocked(uuid) to authenticated, service_role;

alter table public.direct_messages enable row level security;
alter table public.message_blocks enable row level security;

revoke all on public.direct_messages, public.message_blocks from anon, authenticated;
grant select, delete on public.direct_messages to authenticated;
grant insert (sender_id, recipient_id, body) on public.direct_messages to authenticated;
grant update (read_at) on public.direct_messages to authenticated;
grant select, insert, delete on public.message_blocks to authenticated;
grant all on public.direct_messages, public.message_blocks to service_role;

drop policy if exists direct_messages_read on public.direct_messages;
create policy direct_messages_read on public.direct_messages for select to authenticated
using (auth.uid() in (sender_id, recipient_id));

drop policy if exists direct_messages_send on public.direct_messages;
create policy direct_messages_send on public.direct_messages for insert to authenticated
with check (sender_id = auth.uid() and not public.messaging_blocked(recipient_id));

drop policy if exists direct_messages_mark_read on public.direct_messages;
create policy direct_messages_mark_read on public.direct_messages for update to authenticated
using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

drop policy if exists direct_messages_delete on public.direct_messages;
create policy direct_messages_delete on public.direct_messages for delete to authenticated
using (sender_id = auth.uid());

drop policy if exists message_blocks_own on public.message_blocks;
create policy message_blocks_own on public.message_blocks for all to authenticated
using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

-- Limit sending speed in the database, and send one unread notice per sender.
create or replace function public.on_direct_message()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  sender_name text;
  link text := '/dashboard/messages/' || new.sender_id;
begin
  if (select count(*) from direct_messages
      where sender_id = new.sender_id and created_at > now() - interval '1 minute') > 20 then
    raise exception 'Too many messages';
  end if;

  if not exists (
    select 1 from notifications
    where user_id = new.recipient_id and type = 'message' and action_url = link and read_at is null
  ) then
    select display_name into sender_name from public_profiles where id = new.sender_id;
    insert into notifications (user_id, type, title, action_url)
    values (new.recipient_id, 'message', 'New message from ' || coalesce(sender_name, 'a member'), link);
  end if;
  return new;
end;
$$;

drop trigger if exists on_direct_message on public.direct_messages;
create trigger on_direct_message after insert on public.direct_messages
for each row execute function public.on_direct_message();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'direct_messages'
  ) then
    execute 'alter publication supabase_realtime add table public.direct_messages';
  end if;
end;
$$;

notify pgrst, 'reload schema';
commit;

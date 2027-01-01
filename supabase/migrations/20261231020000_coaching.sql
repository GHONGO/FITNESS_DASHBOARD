-- Batch 6: coaching. Safe to run more than once.
begin;

-- Used by the server to send invitations. Browsers cannot call it.
create or replace function public.find_user_id_by_email(lookup text)
returns uuid language sql stable security definer set search_path = public as $$
  select id from auth.users where lower(email) = lower(lookup) limit 1
$$;
revoke all on function public.find_user_id_by_email(text) from public, anon, authenticated;
grant execute on function public.find_user_id_by_email(text) to service_role;

-- Removing someone's coach role also removes their access to clients.
create or replace function public.is_coach_for(client uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from coach_clients c
    join profiles p on p.id = c.coach_id
    where c.coach_id = auth.uid()
      and c.client_id = client
      and c.status = 'active'
      and p.role in ('coach', 'admin')
  );
$$;

notify pgrst, 'reload schema';
commit;

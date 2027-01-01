-- Fails loudly if an access rule stops working.
\set ON_ERROR_STOP on
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@example.com'),
  ('00000000-0000-4000-8000-00000000000b', 'b@example.com'),
  ('00000000-0000-4000-8000-00000000000c', 'c@example.com');
insert into meal_logs (user_id, name) values ('00000000-0000-4000-8000-00000000000a', 'Private meal');
insert into direct_messages (sender_id, recipient_id, body)
values ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b', 'hi');
insert into media_assets (id, owner_id, storage_bucket, object_path, mime_type, size_bytes)
values ('20000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000a', 'forum-media', 'a/x.png', 'image/png', 1);

set role authenticated;
set request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-4000-8000-00000000000c"}';

do $$
declare
  me uuid := auth.uid();
begin
  assert (select count(*) from meal_logs) = 0, 'other members can read meals';
  assert (select count(*) from direct_messages) = 0, 'outsiders can read messages';
  assert (select count(*) from profiles) = 1, 'other profiles are visible';

  begin
    insert into coach_clients (coach_id, client_id, status)
    values (me, '00000000-0000-4000-8000-00000000000a', 'active');
    raise exception 'members can make themselves a coach';
  exception when insufficient_privilege then null;
  end;

  begin
    update profiles set role = 'admin' where id = me;
    assert false, 'members can promote themselves';
  exception when raise_exception then null;
  end;

  begin
    insert into forum_posts (author_id, body, media_asset_id)
    values (me, 'stolen image', '20000000-0000-4000-8000-00000000000a');
    assert false, 'members can attach other people''s images';
  exception when raise_exception then null;
  end;

  begin
    update profiles set avatar_url = 'https://evil.example/x.png' where id = me;
    assert false, 'any photo address is accepted';
  exception when raise_exception then null;
  end;
end;
$$;

reset role;
\echo All access rules passed.

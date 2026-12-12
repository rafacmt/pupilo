-- The class roster. In a real school the teacher, not the student, puts a student in a class: the teacher types the
-- students' first names, and each gets a personal code (ALU- and 8 characters) to hand out on paper. The student types
-- it in the app, with no e-mail and no password, on an anonymous session that becomes that seat. Only a hash of the code
-- is stored, so a code is shown once, when it is made; a lost code is replaced by a new one, which also signs the old
-- device out of the seat. Classes made by a school's staff are closed: only the demo's classes take a class code.

alter table public.members add column access_hash text unique;
revoke select on public.members from authenticated;
grant select (id, class_id, user_id, display_name, joined_at) on public.members to authenticated;

create function private.new_access_code() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea := extensions.gen_random_bytes(8);
  code text := 'ALU-';
begin
  for i in 0..7 loop
    code := code || substr(alphabet, 1 + (get_byte(bytes, i) % char_length(alphabet)), 1);
  end loop;
  return code;
end
$$;

create function private.access_hash(p_code text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(convert_to(upper(btrim(coalesce(p_code, ''))), 'UTF8'), 'sha256'), 'hex')
$$;

revoke all on function private.new_access_code(), private.access_hash(text) from public, anon;

-- add_students(class, names): for the class's teacher; returns each new seat with its code, shown only now.
create function public.add_students(p_class uuid, p_names text[]) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_name text;
  v_code text;
  v_member uuid;
  v_out jsonb := '[]'::jsonb;
begin
  if not private.is_class_teacher(p_class) then
    raise exception 'Only the class''s teacher adds students.' using errcode = '42501';
  end if;
  if coalesce(array_length(p_names, 1), 0) not between 1 and 60
     or (select count(*) from public.members m where m.class_id = p_class) + array_length(p_names, 1) > 60 then
    raise exception 'A class takes at most 60 students.' using errcode = '53400';
  end if;
  foreach v_name in array p_names loop
    v_name := btrim(coalesce(v_name, ''));
    if char_length(v_name) not between 1 and 40 then
      raise exception 'Give each student a first name of 1 to 40 characters.' using errcode = '22023';
    end if;
    v_code := private.new_access_code();
    insert into public.members (class_id, user_id, display_name, access_hash)
    values (p_class, null, v_name, private.access_hash(v_code))
    returning id into v_member;
    v_out := v_out || jsonb_build_array(jsonb_build_object('member_id', v_member, 'name', v_name, 'code', v_code));
  end loop;
  return v_out;
end
$$;

-- new_student_code(member): a new code for a seat; the old code stops working and the device on the seat leaves it.
create function public.new_student_code(p_member uuid) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_class uuid;
  v_code text := private.new_access_code();
begin
  select m.class_id into v_class from public.members m where m.id = p_member;
  if v_class is null or not private.is_class_teacher(v_class) then
    raise exception 'Only the class''s teacher makes a new code.' using errcode = '42501';
  end if;
  update public.members set access_hash = private.access_hash(v_code), user_id = null where id = p_member;
  return v_code;
end
$$;

-- use_student_code(code): the caller's session takes the seat with that code. Five wrong codes in a minute answer 429.
create function public.use_student_code(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_member public.members;
  v_class public.classes;
  v_now timestamptz;
  v_failures private.class_join_failures;
begin
  if v_uid is null then
    raise exception 'Sign in first (an anonymous session is enough).' using errcode = '28000';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('escola.join:' || v_uid::text, 0));
  v_now := clock_timestamp();
  select * into v_failures from private.class_join_failures f where f.user_id = v_uid;
  if v_failures.window_start <= v_now - interval '1 minute' then
    v_failures.failures := null;
  end if;
  if v_failures.failures >= 5 then
    perform set_config('response.status', '429', true);
    return jsonb_build_object('code', 'PT429', 'message', 'Too many attempts. Try again in a minute.', 'details', null, 'hint', null);
  end if;
  select * into v_member from public.members m where m.access_hash = private.access_hash(p_code) for update;
  if not found then
    insert into private.class_join_failures (user_id, window_start, failures)
    values (v_uid, case when v_failures.failures is null then v_now else v_failures.window_start end, coalesce(v_failures.failures, 0) + 1)
    on conflict (user_id) do update set window_start = excluded.window_start, failures = excluded.failures;
    perform set_config('response.status', '404', true);
    return jsonb_build_object('code', 'PT404', 'message', 'No student has this code.', 'details', null, 'hint', null);
  end if;
  -- A session holds one seat per class: a seat it held before in this class is given up.
  update public.members set user_id = null where class_id = v_member.class_id and user_id = v_uid and id <> v_member.id;
  update public.members set user_id = v_uid where id = v_member.id;
  select * into v_class from public.classes c where c.id = v_member.class_id;
  return jsonb_build_object('class_id', v_class.id, 'member_id', v_member.id, 'class_name', v_class.name,
                            'subject', v_class.subject, 'name', v_member.display_name);
end
$$;

revoke all on function public.add_students(uuid, text[]), public.new_student_code(uuid), public.use_student_code(text) from public, anon;
grant execute on function public.add_students(uuid, text[]), public.new_student_code(uuid), public.use_student_code(text) to authenticated;

-- Only the demo's classes take a class code; a school's class is joined with a student's own code.
create or replace function public.join_class(p_code text, p_name text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text := btrim(coalesce(p_name, ''));
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_class public.classes;
  v_member uuid;
  v_now timestamptz;
  v_failures private.class_join_failures;
  v_error text;
  v_status text;
begin
  if v_uid is null then
    raise exception 'Sign in first (an anonymous session is enough).' using errcode = '28000';
  end if;
  if char_length(v_name) not between 1 and 40 then
    raise exception 'Give a first name of 1 to 40 characters.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('escola.join:' || v_uid::text, 0));
  v_now := clock_timestamp();
  select * into v_failures from private.class_join_failures f where f.user_id = v_uid;
  if v_failures.window_start <= v_now - interval '1 minute' then
    v_failures.failures := null;
  end if;
  if v_failures.failures >= 5 then
    v_error := 'Too many attempts. Try again in a minute.';
    v_status := '429';
  elsif v_code !~ '^PUP-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$' then
    v_error := 'Give a valid class code.';
    v_status := '400';
  else
    select * into v_class from public.classes c where c.join_code = v_code for update;
    if not found then
      v_error := 'No class has this code.';
      v_status := '404';
    elsif not v_class.is_demo then
      v_error := 'This class takes students by their own code. Ask your teacher for yours.';
      v_status := '403';
    end if;
  end if;
  if v_error is not null then
    if v_status not in ('429', '403') then
      insert into private.class_join_failures (user_id, window_start, failures)
      values (v_uid, case when v_failures.failures is null then v_now else v_failures.window_start end, coalesce(v_failures.failures, 0) + 1)
      on conflict (user_id) do update set window_start = excluded.window_start, failures = excluded.failures;
    end if;
    perform set_config('response.status', v_status, true);
    return jsonb_build_object('code', 'PT' || v_status, 'message', v_error, 'details', null, 'hint', null);
  end if;
  if (select count(*) from public.members m where m.class_id = v_class.id) >= 60
     and not exists (select 1 from public.members m where m.class_id = v_class.id and m.user_id = v_uid) then
    raise exception 'This class is full.' using errcode = '53400';
  end if;
  insert into public.members (class_id, user_id, display_name)
  values (v_class.id, v_uid, v_name)
  on conflict (class_id, user_id) do update set display_name = excluded.display_name
  returning id into v_member;
  return jsonb_build_object('class_id', v_class.id, 'member_id', v_member, 'class_name', v_class.name, 'subject', v_class.subject);
end
$$;

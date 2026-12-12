create function private.is_class_teacher(p_class uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.classes c
    where c.id = p_class and c.teacher_id = (select auth.uid())
      and (c.school_id is null or exists (
        select 1 from public.staff s
        where s.school_id = c.school_id and s.user_id = c.teacher_id and s.role = 'teacher'
      ))
  )
$$;

revoke all on function private.is_class_teacher(uuid) from public, anon;
grant execute on function private.is_class_teacher(uuid) to authenticated;

create or replace function private.is_teacher(p_class uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_class_teacher(p_class) or exists (
    select 1 from public.classes c where c.id = p_class and private.is_coordinator(c.school_id)
  )
$$;

alter policy "staff reads the school" on public.schools using (private.is_coordinator(id));
alter policy "staff reads the school" on public.schools rename to "coordinator reads the school";
alter policy "teacher, coordinator or member reads the class" on public.classes
  using (private.is_teacher(id) or private.is_member(id));
alter policy "teacher deletes own class" on public.classes using (private.is_class_teacher(id));
alter policy "student reads self, teacher reads class" on public.members
  using (user_id = (select auth.uid()) or private.is_class_teacher(class_id));

create or replace function public.class_overview(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_detail jsonb := private.class_detail(p_class);
  v_totals jsonb;
begin
  select jsonb_build_object(
           'students', count(*),
           'active', count(*) filter (where (s->>'last_active')::timestamptz > now() - interval '7 days'),
           'facts', coalesce(sum((s->>'facts')::int), 0),
           'doubts', coalesce(sum((s->>'doubts')::int), 0),
           'exams', count(*) filter (where (s->>'answered')::int > 0))
    into v_totals
    from jsonb_array_elements(v_detail->'students') s;
  v_detail := v_detail || jsonb_build_object('totals', v_totals);
  if private.is_class_teacher(p_class) then
    return v_detail;
  end if;
  return v_detail || jsonb_build_object('students', '[]'::jsonb);
end
$$;

create or replace function public.delete_my_data() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_members int;
  v_staff int;
begin
  if v_uid is null then
    raise exception 'Sign in first.' using errcode = '28000';
  end if;
  delete from public.members m where m.user_id = v_uid;
  get diagnostics v_members = row_count;
  delete from public.classes c where c.teacher_id = v_uid and c.is_demo and c.school_id is null;
  delete from public.schools s where s.is_demo and private.is_coordinator(s.id);
  delete from public.staff st where st.user_id = v_uid;
  get diagnostics v_staff = row_count;
  return jsonb_build_object('memberships', v_members, 'staff', v_staff);
end
$$;

create table private.school_join_failures (
  user_id uuid primary key references auth.users (id) on delete cascade,
  window_start timestamptz not null,
  failures int not null
);
revoke all on private.school_join_failures from public, anon, authenticated;
alter table private.school_join_failures enable row level security;

create or replace function public.join_school(p_code text, p_display_name text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text := btrim(coalesce(p_display_name, ''));
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_school public.schools;
  v_now timestamptz;
  v_failures private.school_join_failures;
  v_error text;
  v_status text;
begin
  if v_uid is null or coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'Sign in with a confirmed e-mail first; the demo uses seed_demo().' using errcode = '28000';
  end if;
  if char_length(v_name) not between 1 and 60 then
    raise exception 'Give your name.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('escola.school_join:' || v_uid::text, 0));
  v_now := clock_timestamp();
  select * into v_failures from private.school_join_failures f where f.user_id = v_uid;
  if v_failures.window_start <= v_now - interval '1 minute' then
    v_failures.failures := null;
  end if;
  if v_failures.failures >= 5 then
    v_error := 'Too many attempts. Try again in a minute.';
    v_status := '429';
  elsif v_code !~ '^ESC-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$' then
    v_error := 'Give a valid staff code.';
    v_status := '400';
  else
    select * into v_school from public.schools s where s.staff_code = v_code;
    if not found then
      v_error := 'No school has this code.';
      v_status := '404';
    end if;
  end if;
  if v_error is not null then
    if v_status <> '429' then
      insert into private.school_join_failures (user_id, window_start, failures)
      values (v_uid, case when v_failures.failures is null then v_now else v_failures.window_start end, coalesce(v_failures.failures, 0) + 1)
      on conflict (user_id) do update set window_start = excluded.window_start, failures = excluded.failures;
    end if;
    perform set_config('response.status', v_status, true);
    return jsonb_build_object('code', 'PT' || v_status, 'message', v_error, 'details', null, 'hint', null);
  end if;
  insert into public.staff (school_id, user_id, role, display_name)
  values (v_school.id, v_uid, 'teacher', v_name)
  on conflict (school_id, user_id) do update set display_name = excluded.display_name;
  return jsonb_build_object('school_id', v_school.id, 'school_name', v_school.name);
end
$$;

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
    end if;
  end if;
  if v_error is not null then
    if v_status <> '429' then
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

create or replace function private.weekly_facts(p_pupils uuid[]) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_agg(jsonb_build_object('week', w.start::date, 'facts', coalesce(f.count, 0)) order by w.start)
  from (select date_trunc('week', now()) - make_interval(weeks => g) as start from generate_series(0, 7) g) w
  left join (
    select date_trunc('week', case
      when fact->>'at' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T'
        and pg_input_is_valid(fact->>'at', 'timestamp with time zone')
      then (fact->>'at')::timestamptz end) as start, count(*) as count
    from public.pupils p, jsonb_array_elements(p.facts) fact
    where p.id = any (p_pupils) and fact ? 'at'
    group by 1
  ) f on f.start = w.start
$$;

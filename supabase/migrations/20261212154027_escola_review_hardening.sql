-- Hardening from the review of #99 (Devin Review), carried onto the school schema.
-- 1. Pupils and attempts are read directly by their own student only. Teachers and the coordinator read the class
--    through class_overview, so the coordinator cannot reach a student's notebook text through the API.
-- 2. Signed-in users write classes only through create_class and seed_demo; the API keeps delete for delete_class's rules.
-- 3. attempts.question_no is 1 to 6, and pupils.stats.doubts, when present, is a nonnegative integer.
-- 4. join_class checks the code's format and answers HTTP 429 after five bad codes from one session in a minute,
--    so class codes cannot be guessed by brute force. It keeps the 60-member limit.
-- 5. The anonymous 5-class limit is serialised per owner, so parallel requests cannot pass it.

alter policy "student reads own pupils, teacher reads class" on public.pupils using (private.owns_member(member_id));
alter policy "student reads own pupils, teacher reads class" on public.pupils rename to "student reads own pupils";
alter policy "student reads own attempts, teacher reads class" on public.attempts using (private.owns_pupil(pupil_id));
alter policy "student reads own attempts, teacher reads class" on public.attempts rename to "student reads own attempts";

drop policy "teacher creates own class" on public.classes;
drop policy "teacher updates own class" on public.classes;
revoke insert, update on public.classes from authenticated;

alter table public.attempts add constraint attempts_exam_question_no check (question_no between 1 and 6) not valid;
alter table public.pupils add constraint pupils_valid_doubts check (
  not (stats ? 'doubts')
  or (jsonb_typeof(stats->'doubts') = 'number' and (stats->>'doubts')::numeric between 0 and 2147483647
      and trunc((stats->>'doubts')::numeric) = (stats->>'doubts')::numeric)
) not valid;

create table private.class_join_failures (
  user_id uuid primary key references auth.users (id) on delete cascade,
  window_start timestamptz not null,
  failures int not null
);
revoke all on private.class_join_failures from public, anon, authenticated;
alter table private.class_join_failures enable row level security;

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
    select * into v_class from public.classes c where c.join_code = v_code;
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
    -- Raising would roll back the failure count, so the error is the HTTP status and this body.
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

create or replace function private.limit_anonymous_classes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.is_demo := coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false);
  if new.is_demo then
    perform pg_advisory_xact_lock(hashtextextended('escola.classes:' || new.teacher_id::text, 0));
    if (select count(*) from public.classes c where c.teacher_id = new.teacher_id) >= 5 then
      raise exception 'An anonymous session can own at most 5 classes.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end
$$;

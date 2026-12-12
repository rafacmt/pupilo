-- The real flow: a teacher creates a class with its task, a student starts the task and the lesson
-- and exam keep the class's copy up to date. Students write only through these functions now.
--   create_class(school, name, subject, grade, topic, sealed)  a school's staff member opens a class.
--   start_task(assignment)                                     a member's pupil row for a task.
--   sync_pupil(pupil, facts, doubts)                           the notebook as taught, with when.
--   record_exam(pupil, round, results, predicted)              one exam's answers, once per round.
-- class_overview lists students to the class's own teacher only; the coordinator sees the totals.

alter table public.pupils add constraint pupils_facts_limit check (jsonb_array_length(facts) <= 40);

drop policy "student creates own pupil" on public.pupils;
drop policy "student updates own pupil" on public.pupils;
drop policy "student records own attempts" on public.attempts;
revoke insert, update on public.pupils from authenticated;
revoke insert on public.attempts from authenticated;

create function public.create_class(p_school uuid, p_name text, p_subject text, p_grade text, p_topic text, p_sealed text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_class public.classes;
begin
  if v_uid is null or not private.is_staff(p_school) then
    raise exception 'Only the school''s staff can open a class.' using errcode = '42501';
  end if;
  insert into public.classes (teacher_id, school_id, name, subject, grade)
  values (v_uid, p_school, btrim(p_name), btrim(coalesce(p_subject, '')), btrim(coalesce(p_grade, '')))
  returning * into v_class;
  insert into public.assignments (class_id, topic, due_at, sealed_exam)
  values (v_class.id, btrim(p_topic), now() + interval '7 days', nullif(p_sealed, ''));
  return jsonb_build_object('class_id', v_class.id, 'join_code', v_class.join_code);
end
$$;

create function public.start_task(p_assignment uuid) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_member uuid;
  v_topic text;
  v_pupil uuid;
begin
  select m.id, a.topic into v_member, v_topic
  from public.assignments a join public.members m on m.class_id = a.class_id
  where a.id = p_assignment and m.user_id = (select auth.uid());
  if v_member is null then
    raise exception 'Join the class first.' using errcode = '42501';
  end if;
  insert into public.pupils (member_id, assignment_id, name, topic)
  values (v_member, p_assignment, 'Pupilo', v_topic)
  on conflict (member_id, assignment_id) do nothing;
  select p.id into v_pupil from public.pupils p where p.member_id = v_member and p.assignment_id = p_assignment;
  return v_pupil;
end
$$;

create function public.sync_pupil(p_pupil uuid, p_facts jsonb, p_doubts int) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_old jsonb;
  v_new jsonb;
begin
  if not private.owns_pupil(p_pupil) then
    raise exception 'Not your pupil.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_facts) <> 'array' or jsonb_array_length(p_facts) > 40 then
    raise exception 'At most 40 facts.' using errcode = '22023';
  end if;
  select p.facts into v_old from public.pupils p where p.id = p_pupil;
  select coalesce(jsonb_agg(jsonb_build_object(
           'n', (f->>'n')::int,
           'text', left(f->>'text', 500),
           'how', case when f->>'how' in ('typed', 'spoken', 'pasted', 'drawn') then f->>'how' else 'typed' end,
           'at', coalesce((select o->'at' from jsonb_array_elements(v_old) o where o->>'n' = f->>'n' and o->>'text' = f->>'text' limit 1), to_jsonb(now())))
         order by (f->>'n')::int), '[]'::jsonb)
    into v_new
    from jsonb_array_elements(p_facts) f;
  update public.pupils
     set facts = v_new,
         stats = stats || jsonb_build_object('doubts', greatest(0, least(coalesce(p_doubts, 0), 20)),
                                             'pasted', (select count(*) from jsonb_array_elements(v_new) x where x->>'how' = 'pasted')),
         updated_at = now()
   where id = p_pupil;
end
$$;

create function public.record_exam(p_pupil uuid, p_round int, p_results jsonb, p_predicted int) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_assignment uuid;
  r jsonb;
begin
  if not private.owns_pupil(p_pupil) then
    raise exception 'Not your pupil.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_results) <> 'array' or jsonb_array_length(p_results) not between 1 and 20 or p_round not between 1 and 100 then
    raise exception 'Give one result per question.' using errcode = '22023';
  end if;
  for r in select * from jsonb_array_elements(p_results) loop
    insert into public.attempts (pupil_id, round, question_no, accepted, abstained, predicted)
    values (p_pupil, p_round, (r->>'no')::int, (r->>'accepted')::boolean,
            not (r->>'accepted')::boolean and coalesce((r->>'abstained')::boolean, false),
            case when p_predicted between 0 and 20 then p_predicted end)
    on conflict (pupil_id, round, question_no) do nothing;
  end loop;
  -- The class's first exam of a round 1 fills the question list the teacher's panel reads, text only.
  select p.assignment_id into v_assignment from public.pupils p where p.id = p_pupil;
  if p_round = 1 then
    update public.assignments a
       set questions = (select jsonb_agg(left(x->>'question', 300) order by (x->>'no')::int) from jsonb_array_elements(p_results) x)
     where a.id = v_assignment and jsonb_array_length(a.questions) = 0;
  end if;
  update public.pupils set updated_at = now() where id = p_pupil;
end
$$;

revoke all on function public.create_class(uuid, text, text, text, text, text), public.start_task(uuid),
  public.sync_pupil(uuid, jsonb, int), public.record_exam(uuid, int, jsonb, int) from public, anon;
grant execute on function public.create_class(uuid, text, text, text, text, text), public.start_task(uuid),
  public.sync_pupil(uuid, jsonb, int), public.record_exam(uuid, int, jsonb, int) to authenticated;

-- A class takes at most 60 members.
create or replace function public.join_class(p_code text, p_name text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text := btrim(coalesce(p_name, ''));
  v_class public.classes;
  v_member uuid;
begin
  if v_uid is null then
    raise exception 'Sign in first (an anonymous session is enough).' using errcode = '28000';
  end if;
  if char_length(v_name) not between 1 and 40 then
    raise exception 'Give a first name of 1 to 40 characters.' using errcode = '22023';
  end if;
  select * into v_class from public.classes c where c.join_code = upper(btrim(coalesce(p_code, '')));
  if not found then
    raise exception 'No class has this code.' using errcode = 'P0002';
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

alter function public.class_overview(uuid) set schema private;
alter function private.class_overview(uuid) rename to class_detail;
revoke all on function private.class_detail(uuid) from public, anon, authenticated;

create function public.class_overview(p_class uuid) returns jsonb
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
  if exists (select 1 from public.classes c where c.id = p_class and c.teacher_id = (select auth.uid())) then
    return v_detail;
  end if;
  return v_detail || jsonb_build_object('students', '[]'::jsonb);
end
$$;
revoke all on function public.class_overview(uuid) from public, anon;
grant execute on function public.class_overview(uuid) to authenticated;

alter policy "student reads own pupils, teacher reads class" on public.pupils
  using (private.owns_member(member_id));
alter policy "student reads own pupils, teacher reads class" on public.pupils
  rename to "student reads own pupils";
alter policy "student reads own attempts, teacher reads class" on public.attempts
  using (private.owns_pupil(pupil_id));
alter policy "student reads own attempts, teacher reads class" on public.attempts
  rename to "student reads own attempts";

drop function private.pupil_class(uuid);

revoke insert, update on public.classes from authenticated;
grant insert (id, teacher_id, name, subject, grade, created_at),
      update (id, teacher_id, name, subject, grade, created_at) on public.classes to authenticated;

alter table public.attempts add constraint attempts_exam_question_no
  check (question_no between 1 and 6) not valid;

create function private.valid_pupil_doubts(p_stats jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case
    when not (p_stats ? 'doubts') then true
    when jsonb_typeof(p_stats->'doubts') = 'number' then
      (p_stats->'doubts')::numeric between 0 and 2147483647
        and trunc((p_stats->'doubts')::numeric) = (p_stats->'doubts')::numeric
    else false
  end
$$;

revoke all on function private.valid_pupil_doubts(jsonb) from public, anon;
grant execute on function private.valid_pupil_doubts(jsonb) to authenticated;

alter table public.pupils add constraint pupils_valid_doubts
  check (private.valid_pupil_doubts(stats)) not valid;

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
  v_error_code text;
  v_error_message text;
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
    v_error_code := 'PT429';
    v_error_message := 'Too many attempts. Try again in a minute.';
    v_status := '429';
  elsif v_code !~ '^PUP-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$' then
    v_error_code := '22023';
    v_error_message := 'Give a valid class code.';
    v_status := '400';
  else
    select * into v_class from public.classes c where c.join_code = v_code;
    if not found then
      v_error_code := 'P0002';
      v_error_message := 'No class has this code.';
      v_status := '404';
    end if;
  end if;

  if v_error_code is not null then
    if v_status <> '429' then
      insert into private.class_join_failures (user_id, window_start, failures)
      values (v_uid, case when v_failures.failures is null then v_now else v_failures.window_start end,
              coalesce(v_failures.failures, 0) + 1)
      on conflict (user_id) do update
        set window_start = excluded.window_start, failures = excluded.failures;
    end if;
    -- Raising would roll back the failure counter.
    perform set_config('response.status', v_status, true);
    return jsonb_build_object('code', v_error_code, 'message', v_error_message, 'details', null, 'hint', null);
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

create or replace function public.seed_demo() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_class public.classes;
  v_assignment uuid;
  v_member uuid;
  v_pupil uuid;
  v_names text[] := array['Ana', 'Bruno', 'Carla', 'Davi', 'Elisa', 'Felipe', 'Gabi', 'Heitor'];
  -- For each fictional student: facts taught, how many of them were pasted, open doubts,
  -- days since last lesson, predicted score, and which of the 6 questions were accepted.
  v_facts int[] := array[9, 4, 12, 6, 2, 8, 11, 5];
  v_pasted int[] := array[0, 3, 1, 0, 2, 0, 0, 4];
  v_doubts int[] := array[1, 3, 0, 2, 4, 1, 0, 3];
  v_idle int[] := array[0, 1, 0, 2, 9, 0, 1, 8];
  v_predicted int[] := array[5, 5, 6, 4, 3, 4, 6, 5];
  v_accepted text[] := array['111010', '100000', '111110', '110010', '000000', '111000', '111011', '100010'];
  v_fact_text text[] := array[
    'A planta faz o próprio alimento.',
    'A folha tem clorofila, que é verde.',
    'A planta usa a luz do sol.',
    'A raiz puxa água do solo.',
    'A planta pega gás carbônico do ar.',
    'A fotossíntese solta oxigênio.',
    'O alimento da planta é um açúcar.',
    'A clorofila fica nos cloroplastos.',
    'Sem luz a planta não faz fotossíntese.',
    'A seiva leva a água até a folha.',
    'Os estômatos são buracos na folha.',
    'O açúcar vira energia para a planta crescer.'
  ];
  v_facts_json jsonb;
  i int;
  q int;
begin
  if v_uid is null then
    raise exception 'Sign in first (an anonymous session is enough).' using errcode = '28000';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('escola.classes:' || v_uid::text, 0));
  select * into v_class from public.classes c where c.teacher_id = v_uid and c.is_demo order by c.created_at limit 1;
  if found then
    return jsonb_build_object('class_id', v_class.id, 'join_code', v_class.join_code, 'class_name', v_class.name);
  end if;

  insert into public.classes (teacher_id, name, subject, grade)
  values (v_uid, '7º A', 'Ciências', '7º ano')
  returning * into v_class;
  -- The trigger marks anonymous owners' classes as demo; a signed-up teacher asking for the demo gets one too.
  update public.classes set is_demo = true where id = v_class.id;

  insert into public.assignments (class_id, topic, due_at, questions)
  values (v_class.id, 'Fotossíntese', now() + interval '3 days', jsonb_build_array(
    'De onde a planta tira a energia para fazer o próprio alimento?',
    'Que gás a planta pega do ar durante a fotossíntese?',
    'Que gás a planta solta durante a fotossíntese?',
    'Por que a folha é verde?',
    'Por onde o gás entra na folha?',
    'O que aconteceria com a planta se ficasse uma semana no escuro?'
  ))
  returning id into v_assignment;

  for i in 1..array_length(v_names, 1) loop
    insert into public.members (class_id, user_id, display_name, joined_at)
    values (v_class.id, null, v_names[i], now() - interval '6 days')
    returning id into v_member;

    select coalesce(jsonb_agg(jsonb_build_object(
             'n', n,
             'text', v_fact_text[n],
             'how', case when n > v_facts[i] - v_pasted[i] then 'pasted' when n % 3 = 0 then 'spoken' else 'typed' end)
           order by n), '[]'::jsonb)
      into v_facts_json
      from generate_series(1, v_facts[i]) as n;

    insert into public.pupils (member_id, assignment_id, name, topic, facts, stats, level, updated_at)
    values (
      v_member, v_assignment, 'Pupilo de ' || v_names[i], 'Fotossíntese', v_facts_json,
      jsonb_build_object('doubts', v_doubts[i], 'pasted', v_pasted[i], 'days', 6 - least(v_idle[i], 6)),
      case when v_facts[i] >= 10 then 2 when v_facts[i] >= 5 then 1 else 0 end,
      now() - make_interval(days => v_idle[i])
    )
    returning id into v_pupil;

    for q in 1..6 loop
      insert into public.attempts (pupil_id, round, question_no, accepted, predicted, created_at)
      values (v_pupil, 1, q, substr(v_accepted[i], q, 1) = '1', v_predicted[i], now() - make_interval(days => v_idle[i]));
    end loop;
  end loop;

  return jsonb_build_object('class_id', v_class.id, 'join_code', v_class.join_code, 'class_name', v_class.name);
end
$$;

create or replace function public.class_overview(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_class public.classes;
begin
  select * into v_class from public.classes c where c.id = p_class and c.teacher_id = (select auth.uid());
  if not found then
    raise exception 'Only the class''s teacher can see its panel.' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'class', jsonb_build_object('id', v_class.id, 'name', v_class.name, 'subject', v_class.subject,
                                'grade', v_class.grade, 'join_code', v_class.join_code, 'is_demo', v_class.is_demo),
    'assignments', coalesce((
      select jsonb_agg(jsonb_build_object('id', a.id, 'topic', a.topic, 'kind', a.kind, 'due_at', a.due_at,
                                          'questions', a.questions, 'sealed', a.sealed_exam is not null)
                       order by a.created_at)
      from public.assignments a where a.class_id = p_class), '[]'::jsonb),
    'students', coalesce((
      select jsonb_agg(s order by s->>'name')
      from (
        select jsonb_build_object(
          'member_id', m.id,
          'name', m.display_name,
          'joined_at', m.joined_at,
          'demo', m.user_id is null,
          'facts', coalesce(sum(jsonb_array_length(p.facts)), 0),
          'pasted', coalesce(sum((select count(*) from jsonb_array_elements(p.facts) f where f->>'how' = 'pasted')), 0),
          'doubts', coalesce(sum(case when private.valid_pupil_doubts(p.stats) then (p.stats->'doubts')::numeric::int end), 0),
          'level', coalesce(max(p.level), 0),
          'last_active', coalesce(max(p.updated_at), m.joined_at),
          'score', coalesce(latest.score, 0),
          'answered', coalesce(latest.answered, 0),
          'predicted', latest.predicted
        ) as s
        from public.members m
        left join public.pupils p on p.member_id = m.id
        left join lateral (
          select count(*) filter (where t.accepted) as score,
                 count(*) as answered,
                 (array_agg(t.predicted order by t.created_at desc, t.question_no desc))[1] as predicted
          from public.attempts t
          join public.pupils p2 on p2.id = t.pupil_id
          where p2.member_id = m.id
            and t.question_no between 1 and 6
            and t.round = (select max(t2.round) from public.attempts t2
                           where t2.pupil_id = t.pupil_id and t2.question_no between 1 and 6)
          group by t.pupil_id, t.round
          order by max(t.created_at) desc, t.pupil_id
          limit 1
        ) latest on true
        where m.class_id = p_class
        group by m.id, latest.score, latest.answered, latest.predicted
      ) r), '[]'::jsonb),
    'gaps', coalesce((
      select jsonb_agg(jsonb_build_object('assignment_id', g.assignment_id, 'question_no', g.question_no,
                                          'question', g.question, 'missed', g.missed, 'answered', g.answered)
                       order by g.missed::float / g.answered desc, g.question_no)
      from (
        select p.assignment_id, t.question_no,
               a.questions ->> (t.question_no - 1) as question,
               count(*) filter (where not t.accepted) as missed,
               count(*) as answered
        from public.attempts t
        join public.pupils p on p.id = t.pupil_id
        join public.members m on m.id = p.member_id
        join public.assignments a on a.id = p.assignment_id
        where m.class_id = p_class
          and t.question_no between 1 and 6
          and jsonb_typeof(a.questions -> (t.question_no - 1)) = 'string'
          and t.round = (select max(t2.round) from public.attempts t2
                         where t2.pupil_id = t.pupil_id and t2.question_no between 1 and 6)
        group by p.assignment_id, t.question_no, a.questions
      ) g), '[]'::jsonb)
  );
end
$$;

do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end
$$;

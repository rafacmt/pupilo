-- The three calls the app makes besides plain table reads:
--   join_class(code, name)  a signed-in student (anonymous is fine) joins a class by its code.
--   seed_demo()             gives the caller a demo class of 8 fictional students with results.
--   class_overview(class)   the teacher's panel: students, scores, open doubts, pasted facts and
--                           the questions the class misses most. Never a criterion or an answer.

create function public.join_class(p_code text, p_name text) returns jsonb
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
  insert into public.members (class_id, user_id, display_name)
  values (v_class.id, v_uid, v_name)
  on conflict (class_id, user_id) do update set display_name = excluded.display_name
  returning id into v_member;
  return jsonb_build_object('class_id', v_class.id, 'member_id', v_member, 'class_name', v_class.name, 'subject', v_class.subject);
end
$$;

create function public.seed_demo() returns jsonb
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

create function public.class_overview(p_class uuid) returns jsonb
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
          'doubts', coalesce(sum(coalesce((p.stats->>'doubts')::int, 0)), 0),
          'level', coalesce(max(p.level), 0),
          'last_active', coalesce(max(p.updated_at), m.joined_at),
          'score', (
            select count(*) filter (where t.accepted) from public.attempts t
            join public.pupils p2 on p2.id = t.pupil_id
            where p2.member_id = m.id
              and t.round = (select max(t2.round) from public.attempts t2 where t2.pupil_id = t.pupil_id)),
          'answered', (
            select count(*) from public.attempts t
            join public.pupils p2 on p2.id = t.pupil_id
            where p2.member_id = m.id
              and t.round = (select max(t2.round) from public.attempts t2 where t2.pupil_id = t.pupil_id)),
          'predicted', (
            select t.predicted from public.attempts t join public.pupils p2 on p2.id = t.pupil_id
            where p2.member_id = m.id order by t.round desc, t.created_at desc limit 1)
        ) as s
        from public.members m
        left join public.pupils p on p.member_id = m.id
        where m.class_id = p_class
        group by m.id
      ) r), '[]'::jsonb),
    'gaps', coalesce((
      select jsonb_agg(jsonb_build_object('assignment_id', g.assignment_id, 'question_no', g.question_no,
                                          'question', g.question, 'missed', g.missed, 'answered', g.answered)
                       order by g.missed::float / g.answered desc, g.question_no)
      from (
        select p.assignment_id, t.question_no,
               (select a.questions ->> (t.question_no - 1) from public.assignments a where a.id = p.assignment_id) as question,
               count(*) filter (where not t.accepted) as missed,
               count(*) as answered
        from public.attempts t
        join public.pupils p on p.id = t.pupil_id
        join public.members m on m.id = p.member_id
        where m.class_id = p_class
          and t.round = (select max(t2.round) from public.attempts t2 where t2.pupil_id = t.pupil_id)
        group by p.assignment_id, t.question_no
      ) g), '[]'::jsonb)
  );
end
$$;

revoke all on function public.join_class(text, text), public.seed_demo(), public.class_overview(uuid) from public, anon;
grant execute on function public.join_class(text, text), public.seed_demo(), public.class_overview(uuid) to authenticated;

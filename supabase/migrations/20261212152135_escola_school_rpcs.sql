-- create_school(name, display_name)  the caller becomes the coordinator of a new school (e-mail accounts only).
-- join_school(code, display_name)    the caller joins a school as a teacher with its staff code (e-mail accounts only).
-- seed_demo()                        the caller becomes coordinator of a demo school: 4 classes of 8
--                                    fictional students with 8 weeks of lessons and an exam each.
-- school_overview(school)            the school panel; class_overview(class) gains weeks and outcomes.

create function public.create_school(p_name text, p_display_name text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_school public.schools;
begin
  if v_uid is null or coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'Sign in with a confirmed e-mail first; the demo uses seed_demo().' using errcode = '28000';
  end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 80 or char_length(btrim(coalesce(p_display_name, ''))) not between 1 and 60 then
    raise exception 'Give the school''s name and your name.' using errcode = '22023';
  end if;
  insert into public.schools (name) values (btrim(p_name)) returning * into v_school;
  insert into public.staff (school_id, user_id, role, display_name) values (v_school.id, v_uid, 'coordinator', btrim(p_display_name));
  return jsonb_build_object('school_id', v_school.id, 'staff_code', v_school.staff_code);
end
$$;

create function public.join_school(p_code text, p_display_name text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_school public.schools;
begin
  if v_uid is null or coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'Sign in with a confirmed e-mail first; the demo uses seed_demo().' using errcode = '28000';
  end if;
  if char_length(btrim(coalesce(p_display_name, ''))) not between 1 and 60 then
    raise exception 'Give your name.' using errcode = '22023';
  end if;
  select * into v_school from public.schools s where s.staff_code = upper(btrim(coalesce(p_code, '')));
  if not found then
    raise exception 'No school has this code.' using errcode = 'P0002';
  end if;
  insert into public.staff (school_id, user_id, role, display_name)
  values (v_school.id, v_uid, 'teacher', btrim(p_display_name))
  on conflict (school_id, user_id) do update set display_name = excluded.display_name;
  return jsonb_build_object('school_id', v_school.id, 'school_name', v_school.name);
end
$$;

create or replace function public.seed_demo() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_school public.schools;
  v_class public.classes;
  v_first public.classes;
  v_assignment uuid;
  v_member uuid;
  v_pupil uuid;
  v_names text[] := array['Ana', 'Bruno', 'Carla', 'Davi', 'Elisa', 'Felipe', 'Gabi', 'Heitor', 'Iara', 'João', 'Kauê', 'Lara',
                          'Miguel', 'Nina', 'Otávio', 'Paula', 'Renan', 'Sofia', 'Tiago', 'Úrsula', 'Vitor', 'Wesley', 'Yasmin', 'Zeca',
                          'Alice', 'Bento', 'Cecília', 'Dante', 'Ester', 'Fábio', 'Giovana', 'Hugo'];
  v_classes jsonb := '[
    {"name": "9º ano C", "subject": "Ciências", "grade": "9º ano", "topic": "Hereditariedade", "strength": 4,
     "questions": ["O que o DNA guarda?", "Onde fica o DNA na célula?", "O que é um gene?", "Por que filhos se parecem com os pais?", "O que é um alelo dominante?", "O que muda numa mutação?"],
     "facts": ["O DNA fica no núcleo da célula.", "Gene é um pedaço do DNA.", "O filho recebe metade dos genes da mãe e metade do pai.", "Alguns genes mandam mais que outros.", "Mutação é uma mudança no DNA.", "O DNA tem a receita do corpo."]},
    {"name": "8º ano B", "subject": "Ciências", "grade": "8º ano", "topic": "Fases da Lua", "strength": 5,
     "questions": ["Por que a Lua brilha no céu?", "Quanto tempo a Lua leva para passar por todas as fases?", "O que acontece na lua nova?", "Por que vemos a Lua mudar de forma?", "O que é um eclipse da Lua?", "Por que vemos sempre o mesmo lado da Lua?"],
     "facts": ["A Lua não tem luz própria, ela reflete a luz do Sol.", "As fases da Lua levam cerca de 29 dias.", "Na lua nova o lado iluminado fica virado para longe da Terra.", "A Lua gira em volta da Terra.", "A Lua tem quatro fases principais.", "No eclipse da Lua, a Terra fica entre o Sol e a Lua."]},
    {"name": "7º ano A", "subject": "Ciências", "grade": "7º ano", "topic": "Máquinas simples", "strength": 7,
     "questions": ["Para que serve uma alavanca?", "O que é o ponto de apoio de uma alavanca?", "Por que uma rampa deixa mais fácil subir uma carga?", "Como uma roldana ajuda a levantar um peso?", "Que máquina simples é a tesoura?", "Por que uma chave de roda comprida solta o parafuso com menos força?"],
     "facts": ["Alavanca é uma barra que gira num ponto de apoio.", "A tesoura são duas alavancas juntas.", "A rampa é um plano inclinado.", "A roldana é uma roda com uma corda.", "Quanto mais longe do apoio, menos força precisa.", "Máquina simples muda a força que a gente faz."]},
    {"name": "6º ano A", "subject": "Ciências", "grade": "6º ano", "topic": "Célula", "strength": 8,
     "questions": ["Do que todo ser vivo é feito?", "Qual parte da célula guarda o material genético?", "O que a membrana da célula faz?", "Que parte a célula da planta tem e a do animal não?", "Por que não vemos a célula a olho nu?", "O que é um ser unicelular?"],
     "facts": ["Todo ser vivo é feito de células.", "O núcleo guarda o material genético.", "A membrana controla o que entra e sai da célula.", "A célula da planta tem parede celular.", "A célula é muito pequena, precisa de microscópio.", "Unicelular é um ser de uma célula só."]}
  ]'::jsonb;
  c jsonb;
  ci int := 0;
  i int;
  q int;
  k int;
  n_facts int;
  n_pasted int;
  idle int;
  v_facts_json jsonb;
  v_accepted boolean;
begin
  if v_uid is null then
    raise exception 'Sign in first (an anonymous session is enough).' using errcode = '28000';
  end if;
  select s.* into v_school from public.schools s join public.staff st on st.school_id = s.id
   where st.user_id = v_uid and s.is_demo order by s.created_at limit 1;
  if found then
    select * into v_first from public.classes cl where cl.school_id = v_school.id order by cl.created_at limit 1;
    return jsonb_build_object('school_id', v_school.id, 'class_id', v_first.id, 'join_code', v_first.join_code, 'class_name', v_first.name);
  end if;

  insert into public.schools (name, is_demo) values ('Escola Demonstração', true) returning * into v_school;
  insert into public.staff (school_id, user_id, role, display_name) values (v_school.id, v_uid, 'coordinator', 'Prof. Demo');

  for c in select * from jsonb_array_elements(v_classes) loop
    insert into public.classes (teacher_id, school_id, name, subject, grade, created_at)
    values (v_uid, v_school.id, c->>'name', c->>'subject', c->>'grade', now() - make_interval(days => 60 - ci))
    returning * into v_class;
    update public.classes set is_demo = true where id = v_class.id;
    if v_first.id is null then v_first := v_class; end if;

    insert into public.assignments (class_id, topic, due_at, questions)
    values (v_class.id, c->>'topic', now() + interval '3 days', c->'questions')
    returning id into v_assignment;

    for i in 1..8 loop
      k := ci * 8 + i;
      n_facts := 3 + (k * 7) % 11;
      n_pasted := case when k % 5 = 0 then n_facts - 1 when k % 3 = 0 then 1 else 0 end;
      idle := case when k % 7 = 0 then 9 when k % 4 = 0 then 2 else k % 2 end;

      insert into public.members (class_id, user_id, display_name, joined_at)
      values (v_class.id, null, v_names[k], now() - interval '56 days')
      returning id into v_member;

      select jsonb_agg(jsonb_build_object(
               'n', n,
               'text', (c->'facts') ->> ((n - 1) % 6),
               'how', case when n > n_facts - n_pasted then 'pasted' when (n + k) % 3 = 0 then 'spoken' else 'typed' end,
               'at', now() - make_interval(days => idle + (n_facts - n) * (50 / n_facts)))
             order by n)
        into v_facts_json
        from generate_series(1, n_facts) as n;

      insert into public.pupils (member_id, assignment_id, name, topic, facts, stats, level, updated_at)
      values (v_member, v_assignment, 'Pupilo de ' || v_names[k], c->>'topic', v_facts_json,
              jsonb_build_object('doubts', (k * 3) % 4, 'pasted', n_pasted),
              case when n_facts >= 10 then 2 when n_facts >= 6 then 1 else 0 end,
              now() - make_interval(days => idle))
      returning id into v_pupil;

      for q in 1..6 loop
        v_accepted := ((k * 3 + q * 5) % 10) < (c->>'strength')::int + (n_facts - 8) / 3 and q <> 4 - ci % 2;
        insert into public.attempts (pupil_id, round, question_no, accepted, abstained, predicted, created_at)
        values (v_pupil, 1, q, v_accepted, not v_accepted and (k + q) % 3 = 0, least(6, 3 + k % 4), now() - make_interval(days => idle + 1));
      end loop;
    end loop;
    ci := ci + 1;
  end loop;

  return jsonb_build_object('school_id', v_school.id, 'class_id', v_first.id, 'join_code', v_first.join_code, 'class_name', v_first.name);
end
$$;

-- Facts taught per week for the 8 weeks up to now, oldest first, for the given pupils.
create function private.weekly_facts(p_pupils uuid[]) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_agg(jsonb_build_object('week', w.start::date, 'facts', coalesce(f.count, 0)) order by w.start)
  from (select date_trunc('week', now()) - make_interval(weeks => g) as start from generate_series(0, 7) g) w
  left join (
    select date_trunc('week', (fact->>'at')::timestamptz) as start, count(*) as count
    from public.pupils p, jsonb_array_elements(p.facts) fact
    where p.id = any (p_pupils) and fact ? 'at'
    group by 1
  ) f on f.start = w.start
$$;

-- How the given pupils' facts were taught: counts of typed, spoken, pasted and drawn.
create function private.taught_how(p_pupils uuid[]) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'typed', count(*) filter (where fact->>'how' = 'typed'),
    'spoken', count(*) filter (where fact->>'how' = 'spoken'),
    'pasted', count(*) filter (where fact->>'how' = 'pasted'),
    'drawn', count(*) filter (where fact->>'how' = 'drawn'))
  from public.pupils p, jsonb_array_elements(p.facts) fact
  where p.id = any (p_pupils)
$$;

-- Latest-round outcomes of the given pupils: accepted, wrong (answered and not accepted), untaught (abstained).
create function private.outcomes(p_pupils uuid[]) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'knows', count(*) filter (where t.accepted),
    'wrong', count(*) filter (where not t.accepted and not t.abstained),
    'untaught', count(*) filter (where t.abstained))
  from public.attempts t
  where t.pupil_id = any (p_pupils)
    and t.round = (select max(t2.round) from public.attempts t2 where t2.pupil_id = t.pupil_id)
$$;

revoke all on function private.weekly_facts(uuid[]), private.taught_how(uuid[]), private.outcomes(uuid[]) from public, anon, authenticated;

create function public.school_overview(p_school uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_school public.schools;
  v_me public.staff;
  v_classes uuid[];
  v_pupils uuid[];
begin
  select * into v_me from public.staff s where s.school_id = p_school and s.user_id = v_uid;
  if not found then
    raise exception 'Only the school''s staff can see its panel.' using errcode = '42501';
  end if;
  select * into v_school from public.schools s where s.id = p_school;
  select coalesce(array_agg(c.id), '{}') into v_classes from public.classes c
   where c.school_id = p_school and (v_me.role = 'coordinator' or c.teacher_id = v_uid);
  select coalesce(array_agg(p.id), '{}') into v_pupils from public.pupils p join public.members m on m.id = p.member_id
   where m.class_id = any (v_classes);

  return jsonb_build_object(
    'school', jsonb_build_object('id', v_school.id, 'name', v_school.name, 'is_demo', v_school.is_demo,
                                 'staff_code', case when v_me.role = 'coordinator' then v_school.staff_code end),
    'me', jsonb_build_object('name', v_me.display_name, 'role', v_me.role),
    'totals', jsonb_build_object(
      'students', (select count(*) from public.members m where m.class_id = any (v_classes)),
      'active', (select count(distinct p.member_id) from public.pupils p where p.id = any (v_pupils) and p.updated_at > now() - interval '7 days'),
      'facts', (select coalesce(sum(jsonb_array_length(p.facts)), 0) from public.pupils p where p.id = any (v_pupils)),
      'doubts', (select coalesce(sum(coalesce((p.stats->>'doubts')::int, 0)), 0) from public.pupils p where p.id = any (v_pupils)),
      'exams', (select count(distinct (t.pupil_id, t.round)) from public.attempts t where t.pupil_id = any (v_pupils))),
    'weeks', private.weekly_facts(v_pupils),
    'how', private.taught_how(v_pupils),
    'classes', coalesce((
      select jsonb_agg(cls order by (cls->>'stuck')::float desc)
      from (
        select jsonb_build_object(
          'id', c.id, 'name', c.name, 'subject', c.subject, 'join_code', c.join_code,
          'topic', (select a.topic from public.assignments a where a.class_id = c.id order by a.created_at desc limit 1),
          'students', (select count(*) from public.members m where m.class_id = c.id),
          'active', (select count(distinct p.member_id) from public.pupils p join public.members m on m.id = p.member_id
                     where m.class_id = c.id and p.updated_at > now() - interval '7 days'),
          'outcomes', private.outcomes(cp.ids),
          'weeks', private.weekly_facts(cp.ids),
          'stuck', (select coalesce(avg(case when t.accepted then 0 else 1 end), 0) from public.attempts t where t.pupil_id = any (cp.ids))
        ) as cls
        from public.classes c
        cross join lateral (
          select coalesce(array_agg(p.id), '{}') as ids from public.pupils p join public.members m on m.id = p.member_id where m.class_id = c.id
        ) cp
        where c.id = any (v_classes)
      ) r), '[]'::jsonb)
  );
end
$$;

create or replace function public.class_overview(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_class public.classes;
  v_pupils uuid[];
begin
  if not private.is_teacher(p_class) then
    raise exception 'Only the class''s teacher can see its panel.' using errcode = '42501';
  end if;
  select * into v_class from public.classes c where c.id = p_class;
  select coalesce(array_agg(p.id), '{}') into v_pupils from public.pupils p join public.members m on m.id = p.member_id
   where m.class_id = p_class;
  return jsonb_build_object(
    'class', jsonb_build_object('id', v_class.id, 'name', v_class.name, 'subject', v_class.subject, 'school_id', v_class.school_id,
                                'grade', v_class.grade, 'join_code', v_class.join_code, 'is_demo', v_class.is_demo),
    'weeks', private.weekly_facts(v_pupils),
    'how', private.taught_how(v_pupils),
    'outcomes', private.outcomes(v_pupils),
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
                                          'question', g.question, 'missed', g.missed, 'answered', g.answered,
                                          'untaught', g.untaught)
                       order by g.question_no)
      from (
        select p.assignment_id, t.question_no,
               (select a.questions ->> (t.question_no - 1) from public.assignments a where a.id = p.assignment_id) as question,
               count(*) filter (where not t.accepted) as missed,
               count(*) filter (where t.abstained) as untaught,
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

-- The school a signed-in user belongs to, for the escola home: id, name and role.
create function public.my_schools() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'role', st.role, 'is_demo', s.is_demo) order by st.joined_at), '[]'::jsonb)
  from public.staff st join public.schools s on s.id = st.school_id
  where st.user_id = (select auth.uid())
$$;

revoke all on function public.create_school(text, text), public.join_school(text, text), public.school_overview(uuid), public.my_schools() from public, anon;
grant execute on function public.create_school(text, text), public.join_school(text, text), public.school_overview(uuid), public.my_schools() to authenticated;

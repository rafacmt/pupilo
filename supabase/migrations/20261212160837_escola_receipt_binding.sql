-- Binds each exam receipt to the exam and the question text, and narrows table writes.
--   A receipt now signs `pupil|round|no|accepted|abstained|exam|question`, where `exam` is the SHA-256 (hex) of the
--   sealed exam the route graded and `question` the SHA-256 of the question's text. record_exam recomputes the
--   question hash from the text it stores, and in round 1 takes `exam` from the class's own sealed exam, so a
--   student can neither record a round 1 graded on another exam nor change the question the teacher sees.
--   A coordinator may update only a school's name; is_demo and staff_code are set by the functions alone.

create or replace function public.record_exam(p_pupil uuid, p_round int, p_results jsonb, p_predicted int)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_assignment uuid;
  v_class_exam text;
  v_key bytea := decode((select s.value from private.secrets s where s.name = 'receipt'), 'hex');
  v_accepted boolean;
  v_abstained boolean;
  v_no int;
  v_exam text;
  r jsonb;
begin
  if not private.owns_pupil(p_pupil) then
    raise exception 'Not your pupil.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_results) <> 'array' or jsonb_array_length(p_results) not between 1 and 20 or p_round not between 1 and 100 then
    raise exception 'Give one result per question.' using errcode = '22023';
  end if;
  select p.assignment_id, a.sealed_exam into v_assignment, v_class_exam
    from public.pupils p left join public.assignments a on a.id = p.assignment_id where p.id = p_pupil;
  for r in select * from jsonb_array_elements(p_results) loop
    v_no := (r->>'no')::int;
    v_accepted := (r->>'accepted')::boolean;
    v_abstained := not v_accepted and coalesce((r->>'abstained')::boolean, false);
    v_exam := case when p_round = 1 and v_class_exam is not null
                   then encode(sha256(convert_to(v_class_exam, 'UTF8')), 'hex') else coalesce(r->>'exam', '') end;
    if coalesce(length(r->>'question'), 0) not between 1 and 300 or r->>'receipt' is distinct from encode(extensions.hmac(convert_to(
         p_pupil::text || '|' || p_round || '|' || v_no || '|' || (case when v_accepted then 1 else 0 end) || '|'
         || (case when v_abstained then 1 else 0 end) || '|' || v_exam || '|' || encode(sha256(convert_to(r->>'question', 'UTF8')), 'hex'),
         'UTF8'), v_key, 'sha256'), 'hex') then
      raise exception 'A result has no valid receipt from the exam route.' using errcode = '42501';
    end if;
    insert into public.attempts (pupil_id, round, question_no, accepted, abstained, predicted)
    values (p_pupil, p_round, v_no, v_accepted, v_abstained, case when p_predicted between 0 and 20 then p_predicted end)
    on conflict (pupil_id, round, question_no) do nothing;
  end loop;
  if p_round = 1 then
    update public.assignments a
       set questions = (select jsonb_agg(x->>'question' order by (x->>'no')::int) from jsonb_array_elements(p_results) x)
     where a.id = v_assignment and jsonb_array_length(a.questions) = 0;
  end if;
  update public.pupils set updated_at = now() where id = p_pupil;
end
$$;

revoke insert, update on public.schools, public.staff, public.members from authenticated, anon;
grant update (name) on public.schools to authenticated;

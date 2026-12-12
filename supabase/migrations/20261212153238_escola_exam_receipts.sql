-- Exam results a browser cannot forge.
-- /api/exam signs each graded question with HMAC-SHA256 under a key that only the server and the database hold
-- (ESCOLA_RECEIPT_SECRET in the deployment, private.secrets here, generated in the database and never in this file).
-- record_exam stores a round only when every result carries the receipt for its pupil, round, question number,
-- verdict and abstention. The message is `pupil|round|question|accepted|abstained`, booleans as 1 or 0.

create table if not exists private.secrets (name text primary key, value text not null);
revoke all on private.secrets from public, anon, authenticated;
insert into private.secrets (name, value)
values ('receipt', encode(extensions.gen_random_bytes(32), 'hex'))
on conflict (name) do nothing;

create or replace function public.record_exam(p_pupil uuid, p_round int, p_results jsonb, p_predicted int)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_assignment uuid;
  v_key bytea := decode((select s.value from private.secrets s where s.name = 'receipt'), 'hex');
  v_accepted boolean;
  v_abstained boolean;
  v_no int;
  r jsonb;
begin
  if not private.owns_pupil(p_pupil) then
    raise exception 'Not your pupil.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_results) <> 'array' or jsonb_array_length(p_results) not between 1 and 20 or p_round not between 1 and 100 then
    raise exception 'Give one result per question.' using errcode = '22023';
  end if;
  for r in select * from jsonb_array_elements(p_results) loop
    v_no := (r->>'no')::int;
    v_accepted := (r->>'accepted')::boolean;
    v_abstained := not v_accepted and coalesce((r->>'abstained')::boolean, false);
    if r->>'receipt' is distinct from encode(extensions.hmac(convert_to(
         p_pupil::text || '|' || p_round || '|' || v_no || '|' || (case when v_accepted then 1 else 0 end) || '|' || (case when v_abstained then 1 else 0 end),
         'UTF8'), v_key, 'sha256'), 'hex') then
      raise exception 'A result has no valid receipt from the exam route.' using errcode = '42501';
    end if;
    insert into public.attempts (pupil_id, round, question_no, accepted, abstained, predicted)
    values (p_pupil, p_round, v_no, v_accepted, v_abstained, case when p_predicted between 0 and 20 then p_predicted end)
    on conflict (pupil_id, round, question_no) do nothing;
  end loop;
  select p.assignment_id into v_assignment from public.pupils p where p.id = p_pupil;
  if p_round = 1 then
    update public.assignments a
       set questions = (select jsonb_agg(left(x->>'question', 300) order by (x->>'no')::int) from jsonb_array_elements(p_results) x)
     where a.id = v_assignment and jsonb_array_length(a.questions) = 0;
  end if;
  update public.pupils set updated_at = now() where id = p_pupil;
end
$$;

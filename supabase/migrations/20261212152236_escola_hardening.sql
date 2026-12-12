-- Least privilege and a way to erase data (LGPD).
-- 1. Signed-in users keep only the statements the policies use: no TRUNCATE, REFERENCES or TRIGGER.
-- 2. A student may write a pupil's name, facts and stats, never its level; attempts can't be changed once recorded.
-- 3. delete_my_data() erases the caller's memberships (and with them their pupils and attempts) and staff rows;
--    delete_class(id) erases a class with everything in it, for its teacher or the school's coordinator.

revoke truncate, references, trigger on public.classes, public.members, public.assignments, public.pupils,
  public.attempts, public.insights, public.schools, public.staff from authenticated;

revoke insert, update on public.pupils from authenticated;
grant insert (member_id, assignment_id, name, topic, facts, stats, updated_at) on public.pupils to authenticated;
grant update (name, facts, stats, updated_at) on public.pupils to authenticated;
revoke update on public.attempts from authenticated;

create function public.delete_my_data() returns jsonb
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
  delete from public.classes c where c.teacher_id = v_uid and c.is_demo;
  delete from public.schools s where s.is_demo and exists (select 1 from public.staff st where st.school_id = s.id and st.user_id = v_uid);
  delete from public.staff st where st.user_id = v_uid;
  get diagnostics v_staff = row_count;
  return jsonb_build_object('memberships', v_members, 'staff', v_staff);
end
$$;

create function public.delete_class(p_class uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not private.is_teacher(p_class) then
    raise exception 'Only the class''s teacher can delete it.' using errcode = '42501';
  end if;
  delete from public.classes c where c.id = p_class;
end
$$;

revoke all on function public.delete_my_data(), public.delete_class(uuid) from public, anon;
grant execute on function public.delete_my_data(), public.delete_class(uuid) to authenticated;

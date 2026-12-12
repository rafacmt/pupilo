-- Schools and staff for escola.usepupilo.com. A coordinator creates the school and gets a staff code;
-- teachers join it with that code. A coordinator sees every class of the school, a teacher their own.
-- Facts carry the time they were taught (`at`) so the panels can draw weeks; an exam answer the pupil
-- abstained on ("I wasn't taught that") is told apart from a wrong one.

create table public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  staff_code text not null unique,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.staff (
  school_id uuid not null references public.schools (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('coordinator', 'teacher')),
  display_name text not null check (char_length(display_name) between 1 and 60),
  joined_at timestamptz not null default now(),
  primary key (school_id, user_id)
);
create index on public.staff (user_id);

alter table public.classes add column school_id uuid references public.schools (id) on delete cascade;
create index on public.classes (school_id);
alter table public.attempts add column abstained boolean not null default false;

create function private.is_staff(p_school uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.school_id = p_school and s.user_id = (select auth.uid()))
$$;

create function private.is_coordinator(p_school uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.school_id = p_school and s.user_id = (select auth.uid()) and s.role = 'coordinator')
$$;

-- A class's teacher, or the coordinator of its school, may see and manage it.
create or replace function private.is_teacher(p_class uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.classes c
    where c.id = p_class
      and (c.teacher_id = (select auth.uid())
           or exists (select 1 from public.staff s where s.school_id = c.school_id and s.user_id = (select auth.uid()) and s.role = 'coordinator'))
  )
$$;

revoke all on function private.is_staff(uuid), private.is_coordinator(uuid) from public, anon;
grant execute on function private.is_staff(uuid), private.is_coordinator(uuid) to authenticated;

revoke all on public.schools, public.staff from anon, public;
alter table public.schools enable row level security;
alter table public.staff enable row level security;

create policy "staff reads the school" on public.schools for select to authenticated
  using (private.is_staff(id));
create policy "coordinator renames the school" on public.schools for update to authenticated
  using (private.is_coordinator(id)) with check (private.is_coordinator(id));
create policy "staff reads colleagues" on public.staff for select to authenticated
  using (private.is_staff(school_id));
create policy "coordinator removes staff" on public.staff for delete to authenticated
  using (private.is_coordinator(school_id));

drop policy "teacher or member reads the class" on public.classes;
create policy "teacher, coordinator or member reads the class" on public.classes for select to authenticated
  using (teacher_id = (select auth.uid()) or private.is_coordinator(school_id) or private.is_member(id));
drop policy "teacher creates own class" on public.classes;
create policy "teacher creates own class" on public.classes for insert to authenticated
  with check (teacher_id = (select auth.uid()) and (school_id is null or private.is_staff(school_id)));
drop policy "teacher updates own class" on public.classes;
create policy "teacher updates own class" on public.classes for update to authenticated
  using (teacher_id = (select auth.uid())) with check (teacher_id = (select auth.uid()) and (school_id is null or private.is_staff(school_id)));

create function private.new_staff_code() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea;
  code text;
begin
  loop
    bytes := extensions.gen_random_bytes(6);
    code := 'ESC-';
    for i in 0..5 loop
      code := code || substr(alphabet, 1 + (get_byte(bytes, i) % char_length(alphabet)), 1);
    end loop;
    exit when not exists (select 1 from public.schools s where s.staff_code = code);
  end loop;
  return code;
end
$$;
revoke all on function private.new_staff_code() from public, anon;
grant execute on function private.new_staff_code() to authenticated;
alter table public.schools alter column staff_code set default private.new_staff_code();

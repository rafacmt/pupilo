-- Pupilo Escola: classes, members, assignments, pupils, attempts and insights.
-- Every table has row level security. A teacher reads the classes they own; a student reads
-- their own membership, their class's assignments and their own pupils and attempts.
-- No table holds an answer key or a grading criterion: `assignments.sealed_exam` is the
-- AES-GCM text that only the exam route can open, and `assignments.questions` holds question
-- text only, readable by the class's teacher through `class_overview`.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  subject text not null default '' check (char_length(subject) <= 60),
  grade text not null default '' check (char_length(grade) <= 30),
  join_code text not null unique,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.members (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  joined_at timestamptz not null default now(),
  unique (class_id, user_id)
);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  topic text not null check (char_length(topic) between 1 and 120),
  kind text not null default 'teach' check (kind in ('teach', 'project')),
  due_at timestamptz,
  sealed_exam text,
  questions jsonb not null default '[]'::jsonb check (jsonb_typeof(questions) = 'array'),
  created_at timestamptz not null default now()
);

create table public.pupils (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 40),
  topic text not null check (char_length(topic) between 1 and 120),
  facts jsonb not null default '[]'::jsonb check (jsonb_typeof(facts) = 'array'),
  stats jsonb not null default '{}'::jsonb check (jsonb_typeof(stats) = 'object'),
  level int not null default 0,
  updated_at timestamptz not null default now(),
  unique (member_id, assignment_id)
);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  pupil_id uuid not null references public.pupils (id) on delete cascade,
  round int not null check (round >= 1),
  question_no int not null check (question_no between 1 and 20),
  accepted boolean not null,
  predicted int check (predicted between 0 and 20),
  created_at timestamptz not null default now(),
  unique (pupil_id, round, question_no)
);

create table public.insights (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  assignment_id uuid references public.assignments (id) on delete cascade,
  kind text not null check (kind in ('gap', 'paste', 'style')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index on public.classes (teacher_id);
create index on public.members (class_id);
create index on public.members (user_id);
create index on public.assignments (class_id);
create index on public.pupils (member_id);
create index on public.pupils (assignment_id);
create index on public.attempts (pupil_id);
create index on public.insights (class_id);
create index on public.insights (assignment_id);

-- Helpers for the policies. Security definer so a policy on one table can read another
-- without recursing through its policies; kept in a schema the API does not expose.
create function private.is_teacher(p_class uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.classes c where c.id = p_class and c.teacher_id = (select auth.uid()))
$$;

create function private.is_member(p_class uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members m where m.class_id = p_class and m.user_id = (select auth.uid()))
$$;

create function private.owns_member(p_member uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members m where m.id = p_member and m.user_id = (select auth.uid()))
$$;

create function private.pupil_class(p_pupil uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select m.class_id from public.pupils p join public.members m on m.id = p.member_id where p.id = p_pupil
$$;

create function private.owns_pupil(p_pupil uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.pupils p join public.members m on m.id = p.member_id
    where p.id = p_pupil and m.user_id = (select auth.uid())
  )
$$;

create function private.assignment_in_member_class(p_assignment uuid, p_member uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.assignments a join public.members m on m.class_id = a.class_id
    where a.id = p_assignment and m.id = p_member
  )
$$;

revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;

-- Nobody signed out reads or writes anything; signed-in users (anonymous included) go through RLS.
revoke all on public.classes, public.members, public.assignments, public.pupils, public.attempts, public.insights from anon, public;

alter table public.classes enable row level security;
alter table public.members enable row level security;
alter table public.assignments enable row level security;
alter table public.pupils enable row level security;
alter table public.attempts enable row level security;
alter table public.insights enable row level security;

create policy "teacher or member reads the class" on public.classes for select to authenticated
  using (teacher_id = (select auth.uid()) or private.is_member(id));
create policy "teacher creates own class" on public.classes for insert to authenticated
  with check (teacher_id = (select auth.uid()));
create policy "teacher updates own class" on public.classes for update to authenticated
  using (teacher_id = (select auth.uid())) with check (teacher_id = (select auth.uid()));
create policy "teacher deletes own class" on public.classes for delete to authenticated
  using (teacher_id = (select auth.uid()));

-- Students join only through join_class(), so members has no insert policy.
create policy "student reads self, teacher reads class" on public.members for select to authenticated
  using (user_id = (select auth.uid()) or private.is_teacher(class_id));
create policy "teacher removes a member" on public.members for delete to authenticated
  using (private.is_teacher(class_id));

create policy "class reads its assignments" on public.assignments for select to authenticated
  using (private.is_teacher(class_id) or private.is_member(class_id));
create policy "teacher creates assignments" on public.assignments for insert to authenticated
  with check (private.is_teacher(class_id));
create policy "teacher updates assignments" on public.assignments for update to authenticated
  using (private.is_teacher(class_id)) with check (private.is_teacher(class_id));
create policy "teacher deletes assignments" on public.assignments for delete to authenticated
  using (private.is_teacher(class_id));
-- The question list is for the teacher's panel only (class_overview); students see the exam when they take it.
revoke select on public.assignments from authenticated;
grant select (id, class_id, topic, kind, due_at, sealed_exam, created_at) on public.assignments to authenticated;

create policy "student reads own pupils, teacher reads class" on public.pupils for select to authenticated
  using (private.owns_member(member_id) or private.is_teacher((select m.class_id from public.members m where m.id = member_id)));
create policy "student creates own pupil" on public.pupils for insert to authenticated
  with check (private.owns_member(member_id) and private.assignment_in_member_class(assignment_id, member_id));
create policy "student updates own pupil" on public.pupils for update to authenticated
  using (private.owns_member(member_id))
  with check (private.owns_member(member_id) and private.assignment_in_member_class(assignment_id, member_id));

create policy "student reads own attempts, teacher reads class" on public.attempts for select to authenticated
  using (private.owns_pupil(pupil_id) or private.is_teacher(private.pupil_class(pupil_id)));
create policy "student records own attempts" on public.attempts for insert to authenticated
  with check (private.owns_pupil(pupil_id));

create policy "teacher reads insights" on public.insights for select to authenticated
  using (private.is_teacher(class_id));
create policy "teacher writes insights" on public.insights for insert to authenticated
  with check (private.is_teacher(class_id));

-- An anonymous session (the demo teacher, or an agent trying the app) may own at most 5 classes.
create function private.limit_anonymous_classes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false)
     and (select count(*) from public.classes c where c.teacher_id = new.teacher_id) >= 5 then
    raise exception 'An anonymous session can own at most 5 classes.' using errcode = 'P0001';
  end if;
  new.is_demo := coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false);
  return new;
end
$$;
create trigger classes_limit_anonymous before insert on public.classes
  for each row execute function private.limit_anonymous_classes();

-- Class codes: "PUP-" and 6 characters with no look-alikes (0/O, 1/I/L).
create function private.new_join_code() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea;
  code text;
begin
  loop
    bytes := extensions.gen_random_bytes(6);
    code := 'PUP-';
    for i in 0..5 loop
      code := code || substr(alphabet, 1 + (get_byte(bytes, i) % char_length(alphabet)), 1);
    end loop;
    exit when not exists (select 1 from public.classes c where c.join_code = code);
  end loop;
  return code;
end
$$;

alter table public.classes alter column join_code set default private.new_join_code();

revoke all on all functions in schema private from public, anon;
grant execute on function private.new_join_code() to authenticated;

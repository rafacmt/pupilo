-- A daily spend cap shared by every server instance: the public routes that call the model take one unit before each call.
-- The routes call take_spend with the publishable key, so anon may execute it, and the server secret keeps anyone else
-- from spending the cap. Days are counted in Brasília time.
create table private.spend (
  day date not null,
  name text not null,
  count int not null default 0,
  primary key (day, name)
);
revoke all on private.spend from public, anon, authenticated;
alter table private.spend enable row level security;

create function public.take_spend(p_name text, p_limit int, p_secret text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_taken int;
begin
  if p_secret is distinct from (select s.value from private.secrets s where s.name = 'receipt') then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  if char_length(coalesce(p_name, '')) not between 1 and 40 or p_limit not between 1 and 1000000 then
    raise exception 'Give a name and a limit.' using errcode = '22023';
  end if;
  insert into private.spend as s (day, name, count)
  values ((now() at time zone 'America/Sao_Paulo')::date, p_name, 1)
  on conflict (day, name) do update set count = s.count + 1 where s.count < p_limit
  returning s.count into v_taken;
  return v_taken is not null;
end
$$;
revoke all on function public.take_spend(text, int, text) from public;
grant execute on function public.take_spend(text, int, text) to anon, authenticated;

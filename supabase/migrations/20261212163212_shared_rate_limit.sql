-- A per-minute request limit shared by every server instance, so the API routes' limit holds on serverless.
-- The routes call take_hit with the publishable key and the server secret, like take_spend. The key is a SHA-256
-- of the client's address, never the address itself. Rows older than ten minutes are deleted as new ones arrive.
create table private.hits (
  minute timestamptz not null,
  key text not null,
  count int not null default 0,
  primary key (minute, key)
);
revoke all on private.hits from public, anon, authenticated;
alter table private.hits enable row level security;

create function public.take_hit(p_key text, p_limit int, p_secret text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_taken int;
begin
  if p_secret is distinct from (select s.value from private.secrets s where s.name = 'receipt') then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  if coalesce(p_key, '') !~ '^[0-9a-f]{64}$' or p_limit not between 1 and 10000 then
    raise exception 'Give a hashed key and a limit.' using errcode = '22023';
  end if;
  delete from private.hits h where h.minute < now() - interval '10 minutes';
  insert into private.hits as h (minute, key, count)
  values (date_trunc('minute', now()), p_key, 1)
  on conflict (minute, key) do update set count = h.count + 1 where h.count < p_limit
  returning h.count into v_taken;
  return v_taken is not null;
end
$$;
revoke all on function public.take_hit(text, int, text) from public;
grant execute on function public.take_hit(text, int, text) to anon, authenticated;

-- A request must claim a move before it pays for model calls, so replaying the
-- same request in parallel cannot multiply the bill. Saving a move clears the claim.

alter table impostor.games add column busy_until timestamptz;

create function public.impostor_claim(p_token text, p_id uuid, p_version integer) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform impostor.check_token(p_token);
  update impostor.games set busy_until = now() + interval '40 seconds'
   where id = p_id and version = p_version and finished_at is null
     and (busy_until is null or busy_until < now());
  return found;
end $$;

create function impostor.clear_claim() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.version <> old.version then new.busy_until := null; end if;
  return new;
end $$;
create trigger clear_claim before update on impostor.games
  for each row execute function impostor.clear_claim();

revoke all on function impostor.clear_claim() from public, anon, authenticated;
revoke all on function public.impostor_claim(text, uuid, integer) from public, authenticated;
grant execute on function public.impostor_claim(text, uuid, integer) to anon;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_org_id uuid;
begin
  insert into public.orgs (name)
  values (split_part(new.email, '@', 1) || '''s org')
  returning id into new_org_id;

  insert into public.members (org_id, user_id, email, role)
  values (new_org_id, new.id, new.email, 'owner');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

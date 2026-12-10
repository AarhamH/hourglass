insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('contracts', 'contracts', false, 20971520, array['application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = 20971520,
      allowed_mime_types = array['application/pdf'];

create policy contracts_objects_select on storage.objects for select
  using (bucket_id = 'contracts' and public.is_org_member(((storage.foldername(name))[1])::uuid));

create policy contracts_objects_insert on storage.objects for insert
  with check (bucket_id = 'contracts' and public.is_org_member(((storage.foldername(name))[1])::uuid));

create policy contracts_objects_delete on storage.objects for delete
  using (bucket_id = 'contracts' and public.is_org_member(((storage.foldername(name))[1])::uuid));

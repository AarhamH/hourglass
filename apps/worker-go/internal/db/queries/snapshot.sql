-- name: GetOrgName :one
select name
from orgs
where id = $1;

-- name: ListRightsTermsForAudit :many
select
  c.name as creator_name,
  c.handle as creator_handle,
  a.name as asset_name,
  k.file_name as contract_file_name,
  t.usage_type,
  t.channels,
  t.start_date,
  t.end_date,
  t.exclusivity,
  t.source_quote,
  t.source_page,
  t.confirmed_at
from rights_terms t
join contracts k on k.id = t.contract_id and k.org_id = t.org_id
left join creators c on c.id = k.creator_id and c.org_id = t.org_id
left join assets a on a.id = t.asset_id and a.org_id = t.org_id
where t.org_id = $1
order by t.end_date asc nulls last, t.created_at asc;

-- name: InsertAuditLog :exec
insert into audit_log (org_id, actor_id, action, entity_type, after)
values (
  sqlc.arg(org_id),
  sqlc.narg(actor_id),
  'audit_snapshot.created',
  'audit_snapshot',
  jsonb_build_object('path', sqlc.arg(path)::text)
);

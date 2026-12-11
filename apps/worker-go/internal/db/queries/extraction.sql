-- name: InsertCreator :one
insert into creators (org_id, name, handle)
values ($1, $2, null)
returning id;

-- name: UpsertCreatorByHandle :one
insert into creators (org_id, name, handle)
values ($1, $2, $3)
on conflict (org_id, handle) do update set name = excluded.name
returning id;

-- name: InsertAsset :one
insert into assets (org_id, contract_id, creator_id, name)
values ($1, $2, $3, $4)
returning id, name;

-- name: InsertUnconfirmedTerm :exec
insert into rights_terms (
  org_id, contract_id, asset_id, usage_type, channels, start_date, end_date,
  exclusivity, exclusivity_scope, fee_basis, source_quote, source_page,
  confirmed_by, confirmed_at
) values (
  $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, null, null
);

-- name: MarkContractExtracted :exec
update contracts
set creator_id = $2, extraction_status = 'extracted'
where id = $1;

-- name: GetContractForJob :one
select id, org_id, storage_path, extraction_status
from contracts
where id = $1;

-- name: MarkContractExtractionFailed :exec
update contracts
set extraction_status = 'failed'
where id = $1;

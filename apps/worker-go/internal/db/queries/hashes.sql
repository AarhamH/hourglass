-- name: GetAssetForJob :one
select id, org_id, video_path
from assets
where id = $1;

-- name: DeleteAssetHashes :exec
delete from asset_hashes
where asset_id = $1;

-- name: InsertAssetHash :exec
insert into asset_hashes (org_id, asset_id, frame_index, hash)
values ($1, $2, $3, $4);

-- name: MatchAssetHashes :many
select
  m.asset_id::uuid as asset_id,
  m.best_distance::int as best_distance,
  m.matched_frames::int as matched_frames
from public.match_asset_hashes(
  sqlc.arg(org_id)::uuid,
  sqlc.arg(hashes)::bigint[],
  sqlc.arg(max_distance)::int
) as m(asset_id, best_distance, matched_frames);

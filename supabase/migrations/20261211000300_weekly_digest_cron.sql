-- Weekly digest, Mondays 14:00 UTC. Creates no tables.
-- Uses the vault secrets described in 20261210000400_expiry_alerts_cron.sql.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'send-weekly-digest',
  '0 14 * * 1',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
           || '/functions/v1/send-weekly-digest',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key')
    ),
    body := '{}'::jsonb
  );
  $$
);

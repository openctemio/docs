-- Run right before capturing screenshots (the seed runs it once at the end).
--
-- No sensor runs in the scratch stack and the notification channel points at a
-- placeholder webhook, so their status drifts: the sensors go offline after a
-- few minutes and the channel records the failed delivery. This puts them back
-- to what a healthy installation shows, and keeps the demo run "running".

UPDATE sensors s SET
  health = 'online', last_seen_at = now() - interval '20 seconds', metrics_updated_at = now(),
  heartbeat_due_at = now() + interval '30 days', last_offline_at = NULL, updated_at = now()
FROM tenants t
WHERE t.slug = 'example-corp' AND s.tenant_id = t.id AND s.name IN ('dc-a-scanner-01', 'dc-b-scanner-01', 'edge-easm-01', 'build-code-01');

INSERT INTO integrations (id, tenant_id, name, description, category, provider, status, auth_type, config, metadata, created_at)
SELECT md5('demo-channel-' || v.provider)::uuid, i.tenant_id, v.name, v.description, 'notification', v.provider, 'connected', 'token', '{}', v.meta::jsonb, i.created_at
FROM integrations i, tenants t, (VALUES
  ('teams', 'Infrastructure team', 'Fix tasks and deadlines', '{"channel_name": "Infrastructure"}'),
  ('email', 'Weekly digest', 'Summary for the leads', '{}')) AS v(provider, name, description, meta)
WHERE t.slug = 'example-corp' AND i.tenant_id = t.id AND i.category = 'notification' AND i.provider = 'slack' ON CONFLICT DO NOTHING;
INSERT INTO integration_notification_extensions (integration_id, enabled_severities, enabled_event_types)
SELECT id, CASE WHEN provider = 'teams' THEN '["critical", "high", "medium"]'::jsonb ELSE '["critical"]'::jsonb END, '[]'::jsonb
FROM integrations WHERE id IN (md5('demo-channel-teams')::uuid, md5('demo-channel-email')::uuid) ON CONFLICT DO NOTHING;
UPDATE integrations i SET status = 'connected', status_message = NULL, status_code = '', sync_error = NULL,
  last_sync_at = now() - CASE i.provider WHEN 'slack' THEN interval '25 minutes' WHEN 'teams' THEN interval '2 hours' ELSE interval '3 days' END
FROM tenants t
WHERE t.slug = 'example-corp' AND i.tenant_id = t.id AND i.category = 'notification';

UPDATE integrations i SET status = 'connected', status_message = NULL, status_code = '', sync_error = NULL,
  last_sync_at = now() - interval '12 minutes'
FROM tenants t
WHERE t.slug = 'example-corp' AND i.tenant_id = t.id AND i.category = 'ticketing';

-- The server takes back a step no sensor reports on: start the run again.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM scan_runs r JOIN scan_run_steps s ON s.scan_run_id = r.id JOIN commands c ON c.id = s.command_id
             WHERE r.status = 'running' AND s.step_order = 3 AND (c.status <> 'running' OR c.started_at < now() - interval '40 minutes')) THEN
    PERFORM demo.finish_run('Weekly external surface', 0.014, 'running');
  END IF;
END $$;
UPDATE commands c SET window_hold = NULL, window_closed_at = NULL, lease_expires_at = now() + interval '1 day', withheld_reason = NULL, withheld_at = NULL, last_progress_at = now(),
  progress_done = 14, progress_total = 32
FROM scan_run_steps s, scan_runs r WHERE s.command_id = c.id AND r.id = s.scan_run_id AND r.status = 'running' AND c.status = 'running';

UPDATE scan_runs r SET deadline_at = now() + interval '1 day'
FROM tenants t
WHERE t.slug = 'example-corp' AND r.tenant_id = t.id AND r.status = 'running';

UPDATE sensors SET health = 'online', last_seen_at = now() - interval '20 seconds', heartbeat_due_at = now() + interval '30 days'
WHERE tenant_id IS NULL AND name LIKE 'platform-%';

UPDATE users SET locked_until = now() + interval '20 minutes' WHERE email = 'lee.locked@example.net';

-- The queue never reaches the placeholder webhook: its messages count as sent.
UPDATE notification_outbox SET status = 'completed', processed_at = created_at + interval '2 seconds', last_error = NULL, retry_count = 0 WHERE status <> 'completed' OR last_error IS NOT NULL;
UPDATE notification_events SET status = 'completed' WHERE status = 'failed';
UPDATE notification_outbox SET deliveries = (SELECT jsonb_agg(d - 'last_error' - 'next_attempt_at' || '{"status": "success"}') FROM jsonb_array_elements(deliveries) d)
WHERE deliveries::text LIKE '%last_error%';
UPDATE notification_events SET integrations_failed = 0, send_results = (SELECT jsonb_agg(CASE WHEN d->>'status' = 'failed' THEN d - 'error' || '{"status": "success"}' ELSE d END) FROM jsonb_array_elements(send_results) d)
WHERE integrations_failed > 0;

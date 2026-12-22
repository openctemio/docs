-- A Jira connection and the issues it would hold: the Ticketing settings,
-- "Create the issue" and the ticket noise widgets of the Operations template.
--
-- There is no Jira to talk to, so nothing is sent: this writes the connection
-- (jira.example.com, no credential) and the links the platform keeps.

DO $$
DECLARE
  t_id  uuid := (SELECT id FROM tenants WHERE slug = 'example-corp');
  owner uuid := (SELECT id FROM users WHERE email = 'alex@example.com');
  i_id  uuid := 'd0c5d0c5-0000-4000-8000-000000000010';
  g_app uuid;
  g_inf uuid;
BEGIN
  IF t_id IS NULL THEN RAISE EXCEPTION 'organization example-corp not found'; END IF;
  g_app := (SELECT id FROM groups WHERE tenant_id = t_id AND slug = 'application-team');
  g_inf := (SELECT id FROM groups WHERE tenant_id = t_id AND slug = 'infrastructure-team');

  INSERT INTO integrations (id, tenant_id, name, description, category, provider, status, auth_type, base_url, config, last_sync_at, created_by)
  VALUES (i_id, t_id, 'Jira (CTEM project)', 'Issues for the application and infrastructure teams', 'ticketing', 'jira', 'connected', 'token',
    'https://jira.example.com', '{"project_key":"CTEM","issue_type":"Task"}', now() - interval '12 minutes', owner)
  ON CONFLICT DO NOTHING;
  INSERT INTO ticket_create_policies (tenant_id, integration_id, min_severity, always_kev, daily_cap, create_from_status, updated_by)
  VALUES (t_id, i_id, 'high', true, 50, 'confirmed', owner) ON CONFLICT DO NOTHING;

  -- Older findings behind an issue, closed over the last weeks: the outcome
  -- shares need at least ten closes.
  INSERT INTO findings SELECT (jsonb_populate_record(NULL::findings, to_jsonb(f) || jsonb_build_object(
      'id', md5('demo-closed-' || f.id)::uuid, 'fingerprint', md5('demo-closed-fp-' || f.id) || md5(f.id::text),
      'title', f.title || ' on ' || f.asset_name, 'cve_id', NULL,
      'status', CASE WHEN n = 1 THEN 'false_positive' WHEN n = 2 THEN 'duplicate' ELSE 'resolved' END,
      'duplicate_of', CASE WHEN n = 2 THEN f.id END,
      'first_detected_at', now() - (8 + 4 * n) * interval '1 day', 'created_at', now() - (8 + 4 * n) * interval '1 day',
      'last_seen_at', now() - (9 + 4 * n - CASE WHEN n > 7 THEN 9 + n % 3 ELSE 4 + n % 5 END) * interval '1 day', 'resolved_at', now() - (8 + 4 * n - CASE WHEN n > 7 THEN 9 + n % 3 ELSE 4 + n % 5 END) * interval '1 day',
      'last_reopened_at', NULL, 'sla_deadline', NULL))).*
  FROM (SELECT f.*, a.name AS asset_name, row_number() OVER (ORDER BY md5(f.id::text)) AS n FROM findings f JOIN assets a ON a.id = f.asset_id
        WHERE f.tenant_id = t_id AND f.status = 'new' AND f.pentest_campaign_id IS NULL) f
  WHERE n <= 12
  ON CONFLICT DO NOTHING;

  -- One issue for one to three findings, over the last four weeks.
  INSERT INTO ticket_links (tenant_id, integration_id, provider, finding_id, external_id, external_key, project_key, url, role, state, source,
    last_status, external_status_category, last_synced_at, created_at, updated_at)
  SELECT t_id, i_id, 'jira', x.id, (10100 + x.issue)::text, 'CTEM-' || (100 + x.issue), 'CTEM', 'https://jira.example.com/browse/CTEM-' || (100 + x.issue),
    'own', 'active', 'platform',
    CASE x.cat WHEN 'done' THEN 'Done' WHEN 'in_progress' THEN 'In Progress' ELSE 'To Do' END, x.cat,
    now() - interval '12 minutes', now() - x.issue * interval '1 day', now() - interval '12 minutes'
  FROM (
    SELECT f.id, 1 + ((row_number() OVER (ORDER BY f.asset_id, f.id)) - 1) / 2 AS issue,
      -- Most issues agree with their finding; two of each kind are out of step.
      CASE WHEN f.status IN ('resolved', 'false_positive', 'duplicate')
             THEN CASE WHEN substr(md5(f.id::text), 1, 1) IN ('0', '1') THEN 'in_progress' ELSE 'done' END
           WHEN f.status = 'in_progress' THEN 'in_progress'
           WHEN f.status = 'fix_applied' THEN 'done' ELSE 'todo' END AS cat
    FROM findings f
    WHERE f.tenant_id = t_id AND f.pentest_campaign_id IS NULL
      AND (f.status IN ('confirmed', 'in_progress', 'fix_applied', 'resolved', 'false_positive', 'duplicate'))
  ) x
  WHERE NOT EXISTS (SELECT 1 FROM ticket_links tl WHERE tl.tenant_id = t_id);

  -- The team each ticketed finding was routed to.
  INSERT INTO finding_group_assignments (tenant_id, finding_id, group_id)
  SELECT t_id, tl.finding_id, CASE WHEN a.asset_type IN ('repository', 'website', 'application') OR a.name LIKE '%payments%' THEN g_app ELSE g_inf END
  FROM ticket_links tl JOIN findings f ON f.id = tl.finding_id JOIN assets a ON a.id = f.asset_id
  WHERE tl.tenant_id = t_id AND g_app IS NOT NULL AND g_inf IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM finding_group_assignments g WHERE g.finding_id = f.id);

  -- The person who creates a team is in it: Alex is not on either.
  DELETE FROM group_members WHERE user_id = owner AND group_id IN (g_app, g_inf);

  -- The emergency campaign is over: closing one needs finished tasks, which
  -- would need a rescan.
  UPDATE remediation_campaigns SET status = 'completed', completed_at = now() - interval '25 days'
  WHERE tenant_id = t_id AND type = 'emergency';
END $$;

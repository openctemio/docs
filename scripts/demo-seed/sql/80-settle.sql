-- Dates that add up. The platform scores the imported findings in the
-- background and tightens their deadlines from the dates of the import, which
-- leaves many of them late on the first day. This gives each open finding an
-- age inside the window of its priority class, keeps about one in fifteen
-- late, and moves everything that hangs on those dates: timelines, tasks and
-- the daily figures behind the trends. Run when scoring has finished (a few
-- minutes after the imports), before the dashboard data is rebuilt. It can run
-- again.

-- The deadline guard only lets a deadline move later inside an SLA restart.
SET openctem.sla_restart = 'on';

CREATE TEMP TABLE due AS
SELECT f.id, f.status, f.first_detected_at AS was, f.first_detected_at AS at, f.resolved_at, f.resolved_at AS ended, d.days * interval '1 day' AS sla,
  ('x' || substr(md5(f.title || a.name), 17, 7))::bit(28)::int / 268435456.0 AS r3,
  ('x' || substr(md5(f.title || a.name), 9, 7))::bit(28)::int / 268435456.0 AS r2,
  -- A task is late when one finding in it is: only two of them are.
  EXISTS (SELECT 1 FROM remediation_task_members m JOIN remediation_tasks t ON t.id = m.task_id
          WHERE m.finding_id = f.id AND m.left_at IS NULL AND t.title !~ '^(Kernel update|Upgrade FortiOS)') AS in_time
FROM findings f JOIN assets a ON a.id = f.asset_id
CROSS JOIN LATERAL (SELECT CASE f.priority_class WHEN 'P0' THEN 7 WHEN 'P1' THEN 30 WHEN 'P2' THEN 60 ELSE 120 END AS days) d
WHERE f.tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp') AND f.pentest_campaign_id IS NULL AND f.severity <> 'info';
UPDATE due SET at = now() - sla * (CASE WHEN r3 > 0.93 AND NOT in_time THEN 1.02 + r2 * 0.15
    WHEN status = 'new' THEN 0.03 + r2 * 0.45 ELSE 0.08 + r2 * 0.8 END)
WHERE resolved_at IS NULL;
-- Urgent work closed in the last month: an organization that works on its
-- backlog had as many urgent findings a month ago as it has now.
UPDATE findings f SET priority_class = CASE WHEN f.severity = 'critical' AND d.r2 < 0.2 THEN 'P0' ELSE 'P1' END
FROM due d WHERE d.id = f.id AND f.status = 'resolved' AND f.severity IN ('critical', 'high');
UPDATE due d SET at = now() - (31 + d.r2 * 12) * interval '1 day', sla = interval '30 days',
  resolved_at = now() - (31 + d.r2 * 12) * interval '1 day' + (13 + d.r3 * 16) * interval '1 day'
FROM findings f WHERE f.id = d.id AND f.status = 'resolved' AND f.severity IN ('critical', 'high');
-- The most urgent ones were fixed within their week.
UPDATE due d SET sla = interval '7 days', at = now() - (3 + d.r2 * 130) * interval '1 day' - interval '6 days', resolved_at = now() - (3 + d.r2 * 130) * interval '1 day' - interval '6 days' + (2 + d.r3 * 3.6) * interval '1 day'
FROM findings f WHERE f.id = d.id AND f.status = 'resolved' AND f.priority_class = 'P0';
UPDATE due SET resolved_at = now() - interval '3 hours' - r2 * interval '2 days' WHERE resolved_at > now() - interval '2 hours';
UPDATE findings f SET resolved_at = d.resolved_at, verified_at = d.resolved_at, last_seen_at = d.resolved_at - interval '20 hours'
FROM due d WHERE f.id = d.id AND f.status = 'resolved' AND f.resolved_at <> d.resolved_at;
UPDATE findings f SET first_detected_at = d.at, created_at = d.at, sla_started_at = d.at, sla_deadline = d.at + d.sla,
  assigned_at = CASE WHEN f.assigned_to IS NOT NULL THEN d.at + interval '5 hours' END,
  sla_status = CASE WHEN f.resolved_at IS NOT NULL THEN CASE WHEN f.resolved_at > d.at + d.sla THEN 'exceeded' ELSE 'on_track' END
    WHEN d.at + d.sla < now() THEN 'overdue' WHEN d.at + d.sla * 0.8 < now() THEN 'warning' ELSE 'on_track' END
FROM due d WHERE f.id = d.id;
-- The notes about the moved deadlines say nothing about the finding.
DELETE FROM finding_activities a USING due d WHERE a.finding_id = d.id AND (a.activity_type = 'sla_deadline_tightened'
  OR (a.activity_type = 'sla_breach' AND EXISTS (SELECT 1 FROM findings f WHERE f.id = d.id AND f.sla_status <> 'overdue')));
-- What happened to a finding keeps its place between the first day and now.
UPDATE finding_activities a SET created_at = d.at + (COALESCE(d.resolved_at, now()) - d.at) * greatest(0, least(1, extract(epoch FROM a.created_at - d.was) / greatest(1, extract(epoch FROM COALESCE(d.ended, now()) - d.was))))
FROM due d WHERE a.finding_id = d.id AND d.at <> d.was;
UPDATE finding_comments c SET created_at = d.at + (now() - d.at) * greatest(0.05, least(1, extract(epoch FROM c.created_at - d.was) / greatest(1, extract(epoch FROM now() - d.was))))
FROM due d WHERE c.finding_id = d.id AND d.resolved_at IS NULL AND d.at <> d.was;

-- A task is due with its first open finding, or on the day a person chose.
UPDATE remediation_tasks t SET
  deadline = least(m.first, t.manual_deadline),
  deadline_source = CASE WHEN t.manual_deadline <= COALESCE(m.first, t.manual_deadline) THEN 'manual' ELSE 'member' END
FROM (SELECT m.task_id, min(f.sla_deadline) AS first FROM remediation_task_members m JOIN findings f ON f.id = m.finding_id
      WHERE m.left_at IS NULL AND f.resolved_at IS NULL GROUP BY 1) m
WHERE m.task_id = t.id AND t.tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp');

-- The owner of the organization has work of their own, and other people ask.
UPDATE findings f SET assigned_to = al.id, assigned_by = al.id, assigned_at = f.first_detected_at + interval '5 hours', reviewer_id = jo.id
FROM users al, users jo
WHERE al.email = 'alex@example.com' AND jo.email = 'jordan@example.com' AND f.id IN (
  SELECT f.id FROM findings f JOIN due d ON d.id = f.id WHERE d.resolved_at IS NULL AND f.status IN ('confirmed', 'in_progress', 'fix_applied')
    AND f.severity IN ('critical', 'high', 'medium') ORDER BY md5(f.title || d.r2) LIMIT 11);
UPDATE finding_status_approvals a SET requested_by = u.id, created_at = now() - n.n * interval '9 hours', decide_by = now() - n.n * interval '9 hours' + interval '14 days'
FROM (SELECT id, row_number() OVER (ORDER BY md5(justification)) AS n FROM finding_status_approvals WHERE status = 'pending') n,
  (SELECT id, row_number() OVER (ORDER BY email) AS n FROM users WHERE email ~ '^(avery|dana|noor|casey|jamie|sam)@example\.com$') u
WHERE a.id = n.id AND u.n = 1 + (n.n % 5);

-- The backlog of an organization that works on it: most of the slower findings
-- were already there three months ago, and many of them are closed since.
UPDATE findings f SET first_detected_at = x.at, created_at = least(f.created_at, x.at)
FROM (SELECT id, now() - (96 + ('x' || substr(md5(id::text), 1, 7))::bit(28)::int % 70) * interval '1 day' AS at FROM findings
      WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp') AND pentest_campaign_id IS NULL AND priority_class IN ('P2', 'P3')
        AND first_detected_at > now() - interval '90 days' AND first_detected_at < now() - interval '7 days'
        AND (resolved_at IS NULL OR resolved_at > now() - interval '90 days')) x WHERE x.id = f.id;

-- The likely, less severe ones were known for longer than the deadline that ranking gave them.
UPDATE findings f SET first_detected_at = x.at, created_at = least(f.created_at, x.at)
FROM (SELECT id, now() - (33 + ('x' || substr(md5(id::text), 1, 7))::bit(28)::int % 85) * interval '1 day' AS at FROM findings
      WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp') AND pentest_campaign_id IS NULL AND priority_class = 'P1'
        AND severity IN ('medium', 'low', 'info') AND resolved_at IS NULL) x WHERE x.id = f.id;

-- The daily figures behind the trends, counted from the findings.
UPDATE risk_snapshots s SET p0_open = c.p0, p1_open = c.p1, p2_open = c.p2, p3_open = c.p3,
  findings_open = c.p0 + c.p1 + c.p2 + c.p3, findings_closed_today = c.closed
FROM (SELECT day, closed, p0, p1, p2, p3
  FROM (SELECT g.day, current_date - g.day::date AS age, count(*) FILTER (WHERE f.priority_class = 'P0' AND f.open_then) AS p0, count(*) FILTER (WHERE f.priority_class = 'P1' AND f.open_then) AS p1,
        count(*) FILTER (WHERE f.priority_class = 'P2' AND f.open_then) AS p2, count(*) FILTER (WHERE f.priority_class = 'P3' AND f.open_then) AS p3,
        count(*) FILTER (WHERE f.closed = g.day) AS closed
      FROM generate_series(current_date - 180, current_date - 1, interval '1 day') AS g(day)
      LEFT JOIN LATERAL (SELECT f.priority_class, f.resolved_at::date AS closed,
          f.first_detected_at::date <= g.day AND (f.resolved_at IS NULL OR f.resolved_at::date > g.day) AS open_then
        FROM findings f WHERE f.tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp')) f ON true
      GROUP BY g.day) days) c
WHERE s.snapshot_date = c.day::date AND s.tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp');

-- Fixes somebody checked: the retests and covered scans of the closed findings,
-- three findings that came back, and the day each exposure was first seen.
UPDATE findings f SET validation_outcome = 'not_reproducible'
WHERE f.tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp') AND f.status = 'resolved' AND f.verification IN ('covered_scan', 'retest');
UPDATE findings f SET validation_outcome = 'reproducible'
WHERE f.tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp') AND f.status IN ('confirmed', 'in_progress')
  AND EXISTS (SELECT 1 FROM validation_evidence v WHERE v.finding_id = f.id AND v.outcome = 'detected');
INSERT INTO validation_evidence (id, tenant_id, finding_id, executor_kind, outcome, summary, created_at)
SELECT md5('demo-fixed-' || f.id)::uuid, f.tenant_id, f.id, 'nuclei', 'not_detected', 'The request that showed the weakness no longer does.', f.resolved_at
FROM findings f WHERE f.tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp') AND f.status = 'resolved' AND f.verification IN ('covered_scan', 'retest')
ON CONFLICT (id) DO UPDATE SET created_at = EXCLUDED.created_at;
UPDATE finding_retests r SET created_at = f.resolved_at - interval '20 minutes', completed_at = f.resolved_at, deadline_at = f.resolved_at
FROM findings f WHERE f.id = r.finding_id AND f.status = 'resolved' AND f.tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp');
UPDATE findings SET reopen_count = 1, last_reopened_at = first_detected_at + (now() - first_detected_at) * 0.7
WHERE id IN (SELECT d.id FROM due d JOIN findings f ON f.id = d.id WHERE f.status = 'in_progress' AND d.at > now() - interval '50 days' ORDER BY d.r2 LIMIT 3);
UPDATE exposure_events e SET first_seen_at = now() - x.r * x.r * interval '95 days' - interval '2 hours', created_at = now() - x.r * x.r * interval '95 days' - interval '2 hours',
  state = CASE WHEN x.q < 0.28 THEN 'resolved' WHEN x.q < 0.33 THEN 'accepted' ELSE 'active' END,
  resolved_at = CASE WHEN x.q < 0.28 THEN now() - x.r * x.r * x.q * interval '95 days' END
FROM (SELECT id, ('x' || substr(md5(title || fingerprint), 1, 7))::bit(28)::int / 268435456.0 AS r, ('x' || substr(md5(title || fingerprint), 9, 7))::bit(28)::int / 268435456.0 AS q
      FROM exposure_events WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp') AND source NOT IN ('easm-dns', 'cert-monitor')) x
WHERE e.id = x.id;
UPDATE threat_alerts a SET created_at = x.at, event_at = x.at, planned_at = x.at
FROM (SELECT id, now() - (('x' || substr(md5(vuln_id), 1, 7))::bit(28)::int % 26) * interval '1 day' - interval '3 hours' AS at FROM threat_alerts WHERE state = 'new') x WHERE x.id = a.id;

-- The patch campaign holds the big updates.
UPDATE remediation_tasks t SET campaign_id = c.id FROM remediation_campaigns c
WHERE c.name = 'Patch critical vulnerabilities' AND t.tenant_id = c.tenant_id AND t.title ~ '^(Upgrade Apache|Install the August|Update OpenSSH|Upgrade Tomcat)';
UPDATE remediation_tasks SET campaign_id = NULL WHERE title LIKE 'Kernel update%' AND tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp');
UPDATE report_schedules SET last_run_at = date_trunc('week', now()) + interval '7 hours', last_status = 'success', run_count = 9, created_at = now() - interval '70 days';

-- One exposed file with its whole story: seen, still there after the first fix, gone after the second.
INSERT INTO validation_evidence (id, tenant_id, finding_id, executor_kind, outcome, summary, created_at)
SELECT md5('demo-story-' || x.n || f.id)::uuid, f.tenant_id, f.id, 'nuclei', 'detected', x.summary, f.resolved_at - x.before
FROM findings f JOIN assets a ON a.id = f.asset_id,
  (VALUES (1, 'The backup file is still served after the first fix.', interval '6 days 3 hours'), (2, 'The backup file can be downloaded without signing in.', interval '19 days 5 hours')) x(n, summary, before)
WHERE f.tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp') AND f.title = 'Backup File - Exposed' AND f.status = 'resolved' AND a.name = 'https://shop.example.org'
ON CONFLICT (id) DO UPDATE SET created_at = EXCLUDED.created_at;
-- The page reads the stored result, not the columns beside it.
UPDATE validation_evidence SET evidence = jsonb_build_object('ExecutorKind', executor_kind, 'Technique', COALESCE(technique, ''), 'Outcome', outcome, 'Summary', summary, 'StartedAt', created_at - interval '40 seconds', 'EndedAt', created_at)
WHERE evidence = '{}'::jsonb AND tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp');
UPDATE findings SET resolution = 'Backup file removed from the web server; the next check no longer finds it.'
WHERE title = 'Backup File - Exposed' AND status = 'resolved' AND tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp');

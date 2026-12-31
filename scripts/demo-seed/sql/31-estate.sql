-- Half a year of work on the findings of the estate (estate.ts).
--
-- The imports create every finding today, as new. This gives each one a place
-- in the program: when it was found, who has it, how far it is and, for a bit
-- less than half, when and how it was closed. The findings the pages name keep
-- the state the seed gave them. Stable: the choice depends on the finding's
-- title and asset, not on ids. Run after 30-history.sql.

DROP TABLE IF EXISTS pg_temp.plan;
CREATE TEMP TABLE plan AS
WITH base AS (
  SELECT f.id, f.tenant_id, f.severity, f.asset_id, f.created_at,
         COALESCE(f.sla_deadline - f.first_detected_at,
           CASE f.severity WHEN 'critical' THEN 15 WHEN 'high' THEN 30 WHEN 'medium' THEN 90 ELSE 180 END * interval '1 day') AS sla,
         ('x' || substr(md5(f.title || a.name), 1, 7))::bit(28)::int / 268435456.0 AS r1,
         ('x' || substr(md5(f.title || a.name), 9, 7))::bit(28)::int / 268435456.0 AS r2,
         ('x' || substr(md5(f.title || a.name), 17, 7))::bit(28)::int / 268435456.0 AS r3
  FROM findings f JOIN assets a ON a.id = f.asset_id
  WHERE f.tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp')
    AND f.status = 'new' AND f.assigned_to IS NULL AND f.pentest_campaign_id IS NULL
), state AS (
  SELECT *, CASE WHEN r1 < 0.44 THEN 'resolved' WHEN r1 < 0.47 THEN 'false_positive' WHEN r1 < 0.50 THEN 'accepted'
                 WHEN r1 < 0.54 THEN 'fix_applied' WHEN r1 < 0.66 THEN 'in_progress' WHEN r1 < 0.80 THEN 'confirmed'
                 WHEN r1 < 0.84 THEN 'in_review' ELSE 'new' END AS status
  FROM base
)
SELECT *,
  CASE WHEN status IN ('resolved', 'false_positive', 'accepted')
         -- Closed work: found over the last 170 days, fixed inside its deadline nine times in ten.
         THEN now() - (170 * r2) * interval '1 day' - sla * 0.15
       WHEN status = 'new' THEN now() - LEAST(sla * 0.5, interval '9 days') * r2 - interval '3 hours'
       -- Open work: most well inside the deadline, a few close to it, a few late.
       ELSE now() - sla * (CASE WHEN r3 > 0.95 THEN 1.02 + r2 * 0.2 WHEN r3 > 0.88 THEN 0.86 + r2 * 0.12 ELSE 0.08 + r2 * 0.7 END) END AS found_at,
  sla * (CASE WHEN r3 > 0.91 THEN 1.05 + r2 * 0.3 ELSE 0.12 + r3 * 0.8 END) AS fix_time
FROM state;
ALTER TABLE plan ADD closed_at timestamptz, ADD person uuid;
UPDATE plan SET closed_at = LEAST(found_at + fix_time, now() - (r3 * 60 + 2) * interval '1 hour')
WHERE status IN ('resolved', 'false_positive', 'accepted');
UPDATE plan p SET found_at = GREATEST(found_at, now() - interval '178 days');
-- The assignee is the owner of the asset; new findings wait for one.
UPDATE plan p SET person = (SELECT o.user_id FROM asset_owners o WHERE o.asset_id = p.asset_id AND o.user_id IS NOT NULL ORDER BY (o.ownership_type = 'primary') DESC LIMIT 1)
WHERE status <> 'new' OR r3 < 0.35;

UPDATE findings f SET
  status = p.status,
  first_detected_at = p.found_at, created_at = p.found_at, sla_started_at = p.found_at,
  sla_deadline = p.found_at + p.sla,
  sla_status = CASE WHEN p.closed_at IS NOT NULL THEN CASE WHEN p.closed_at > p.found_at + p.sla THEN 'exceeded' ELSE 'on_track' END
                    WHEN p.found_at + p.sla < now() THEN 'overdue'
                    WHEN p.found_at + p.sla * 0.8 < now() THEN 'warning' ELSE 'on_track' END,
  last_seen_at = COALESCE(p.closed_at - interval '20 hours', now() - interval '2 hours'),
  assigned_to = p.person, assigned_at = CASE WHEN p.person IS NOT NULL THEN p.found_at + interval '5 hours' END,
  assigned_by = CASE WHEN p.person IS NOT NULL THEN al.id END,
  reviewer_id = CASE WHEN p.status IN ('in_progress', 'fix_applied', 'resolved', 'confirmed') THEN CASE WHEN p.person = al.id THEN jo.id ELSE al.id END END,
  reviewer_at = CASE WHEN p.status IN ('in_progress', 'fix_applied', 'resolved', 'confirmed') THEN p.found_at + interval '6 hours' END,
  resolved_at = p.closed_at,
  resolved_by = CASE WHEN p.closed_at IS NOT NULL THEN COALESCE(p.person, al.id) END,
  resolution = CASE p.status WHEN 'resolved' THEN 'Update installed; the next scan no longer finds it.'
                             WHEN 'false_positive' THEN 'The affected component is not installed on this host.'
                             WHEN 'accepted' THEN 'The host is isolated and is replaced this quarter.' END,
  closure_reason = CASE p.status WHEN 'resolved' THEN 'fixed' WHEN 'false_positive' THEN 'component_not_present' WHEN 'accepted' THEN 'risk_accepted' END,
  verification = CASE WHEN p.status = 'resolved' THEN CASE WHEN p.r3 < 0.62 THEN 'covered_scan' WHEN p.r3 < 0.85 THEN 'retest' ELSE 'security_review' END
                      WHEN p.status = 'false_positive' THEN 'security_review' END,
  verified_at = CASE WHEN p.status = 'resolved' THEN p.closed_at END,
  acceptance_expires_at = CASE WHEN p.status = 'accepted' THEN now() + (20 + 150 * p.r3) * interval '1 day' END
FROM plan p, users al, users jo
WHERE f.id = p.id AND al.email = 'alex@example.com' AND jo.email = 'jordan@example.com';

-- The timeline of each finding: assigned, then one line per state.
INSERT INTO finding_activities (tenant_id, finding_id, activity_type, actor_type, actor_id, actor_name, changes, created_at)
SELECT p.tenant_id, p.id, 'assigned', 'user', al.id, al.name,
       jsonb_build_object('assignee_id', u.id, 'assignee_name', u.name, 'assignee_email', u.email), p.found_at + interval '5 hours'
FROM plan p JOIN users u ON u.id = p.person JOIN users al ON al.email = 'alex@example.com';
INSERT INTO finding_activities (tenant_id, finding_id, activity_type, actor_type, actor_id, actor_name, changes, created_at)
SELECT p.tenant_id, p.id, 'status_changed', 'user', u.id, u.name,
       jsonb_build_object('old_status', w.from_s, 'new_status', w.to_s), p.found_at + (COALESCE(p.closed_at, now()) - p.found_at) * w.at
FROM plan p
JOIN LATERAL (VALUES ('new', 'confirmed', 0.12, '{confirmed,in_progress,fix_applied,resolved}'::text[]),
                     ('confirmed', 'in_progress', 0.3, '{in_progress,fix_applied,resolved}'),
                     ('in_progress', 'fix_applied', 0.8, '{fix_applied,resolved}'),
                     ('fix_applied', 'resolved', 1.0, '{resolved}'),
                     ('new', 'false_positive', 1.0, '{false_positive}'), ('new', 'accepted', 1.0, '{accepted}'),
                     ('new', 'in_review', 0.4, '{in_review}')) AS w(from_s, to_s, at, applies) ON p.status = ANY (w.applies)
JOIN users u ON u.id = CASE WHEN w.to_s IN ('in_progress', 'fix_applied') AND p.person IS NOT NULL THEN p.person ELSE (SELECT id FROM users WHERE email = 'alex@example.com') END;

-- Comments on a few open findings.
INSERT INTO finding_comments (id, tenant_id, finding_id, author_id, content, created_at)
SELECT gen_random_uuid(), p.tenant_id, p.id, p.person,
  (ARRAY['Change is planned for the maintenance window on Thursday.', 'Test systems are updated; production follows after the weekend.',
         'Waiting for the new package in the internal mirror.', 'Restart agreed with the service owner.'])[1 + floor(p.r2 * 3.99)::int],
  now() - p.r3 * interval '5 days'
FROM plan p WHERE p.status = 'in_progress' AND p.person IS NOT NULL AND p.r3 < 0.5;
UPDATE findings f SET comments_count = (SELECT count(*) FROM finding_comments c WHERE c.finding_id = f.id) WHERE f.id IN (SELECT id FROM plan);

-- Assets: when each was first seen, and how much depends on it.
UPDATE assets a SET
  first_seen = now() - (20 + (('x' || substr(md5(a.name), 1, 4))::bit(16)::int % 330)) * interval '1 day',
  created_at = now() - (20 + (('x' || substr(md5(a.name), 1, 4))::bit(16)::int % 330)) * interval '1 day',
  last_seen = now() - (('x' || substr(md5(a.name), 5, 4))::bit(16)::int % 26) * interval '1 hour',
  criticality = CASE WHEN a.asset_type NOT IN ('host', 'ip_address', 'service') THEN a.criticality
    WHEN a.name ~ '^(dc-|orders-db|pay-|exchange|vcenter)' THEN 'critical' WHEN a.name ~ '^(db-|app-|gw-|sw-core|files-|k8s)' THEN 'high'
    WHEN a.name ~ '^(ws-|wiki|ns-|cache)' THEN 'low' ELSE a.criticality END
FROM tenants t WHERE t.slug = 'example-corp' AND a.tenant_id = t.id AND a.created_at > now() - interval '1 day';

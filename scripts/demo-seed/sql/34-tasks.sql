-- Remediation tasks part way: the findings one update already closed on other
-- hosts belong to the task too. The API takes open findings only, because a
-- real task gets its members before they are fixed.

INSERT INTO remediation_task_members (tenant_id, task_id, finding_id, role, join_source, joined_at)
SELECT DISTINCT ON (c.id) t.tenant_id, t.id, c.id, 'primary', m.join_source, c.resolved_at - interval '6 days'
FROM remediation_tasks t
JOIN remediation_task_members m ON m.task_id = t.id AND m.left_at IS NULL
JOIN findings o ON o.id = m.finding_id
JOIN findings c ON c.tenant_id = t.tenant_id AND c.title = o.title AND c.status = 'resolved' AND c.resolved_at > now() - interval '75 days'
WHERE t.tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp')
  AND NOT EXISTS (SELECT 1 FROM remediation_task_members x WHERE x.finding_id = c.id)
ORDER BY c.id, t.created_at;

UPDATE remediation_tasks t SET member_count = n.members, open_count = n.open, in_progress_count = n.doing, fix_applied_count = n.applied,
  closed_count = n.closed, verified_count = n.verified, created_at = now() - (6 + n.members) * interval '1 day',
  state = CASE WHEN n.doing + n.applied + n.closed > 0 THEN 'in_progress' ELSE 'open' END
FROM (SELECT m.task_id, count(*) AS members, count(*) FILTER (WHERE f.status IN ('new', 'in_review', 'confirmed')) AS open,
        count(*) FILTER (WHERE f.status = 'in_progress') AS doing, count(*) FILTER (WHERE f.status = 'fix_applied') AS applied,
        count(*) FILTER (WHERE f.status = 'resolved') AS closed, count(*) FILTER (WHERE f.status = 'resolved' AND f.verification IN ('covered_scan', 'retest')) AS verified
      FROM remediation_task_members m JOIN findings f ON f.id = m.finding_id WHERE m.left_at IS NULL GROUP BY m.task_id) n
WHERE n.task_id = t.id AND t.tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp') AND n.members > 1;

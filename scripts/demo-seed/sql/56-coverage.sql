-- Scan coverage: the demo runs of sql/20-scan-runs.sql reached most assets, so
-- their checks count as done. A few stay "Not scanned in 30 days".

UPDATE asset_coverage c SET state = 'covered', reason = '', last_success_at = now() - interval '7 hours', last_attempt_at = now() - interval '7 hours',
  last_outcome = 'ok', queued_at = NULL, next_due_at = now() + interval '20 hours', updated_at = now()
FROM assets a JOIN tenants t ON t.id = a.tenant_id
WHERE t.slug = 'example-corp' AND c.tenant_id = a.tenant_id AND c.asset_id = a.id
  AND c.state NOT IN ('not_applicable', 'blocked')
  AND a.name NOT IN ('status.example.org', 'mail.example.com', 'https://staging.example.com', 'staging.example.com', 'www.example.net', 'www.example.org');

-- Workflows the organization made itself, not from a template that was retired since.
UPDATE scan_workflows w SET source_template_id = NULL
FROM tenants t WHERE t.slug = 'example-corp' AND w.tenant_id = t.id;

-- Validation: evidence on about half of the open findings, and a few retests this month.
INSERT INTO validation_evidence (id, tenant_id, finding_id, executor_kind, outcome, summary, created_at)
SELECT md5('demo-evidence-' || f.id)::uuid, f.tenant_id, f.id, 'nuclei', 'detected', 'Reproduced from the scanner request.', now() - interval '6 days'
FROM findings f JOIN tenants t ON t.id = f.tenant_id
WHERE t.slug = 'example-corp' AND f.status IN ('new', 'confirmed', 'in_progress', 'fix_applied') AND substr(md5(f.id::text), 1, 1) < 'a'
ON CONFLICT DO NOTHING;
INSERT INTO finding_retests (id, tenant_id, finding_id, asset_id, trigger, status, outcome, prior_status, result_status, template_id, target, deadline_at, created_at, completed_at, reason_code, method)
SELECT md5('demo-retest-' || f.id)::uuid, f.tenant_id, f.id, f.asset_id, 'manual', 'completed', 'confirmed_fixed', 'fix_applied', 'resolved', 'demo', a.name,
  f.resolved_at, f.resolved_at - interval '20 minutes', f.resolved_at, 'not_matched', 'tool'
FROM findings f JOIN tenants t ON t.id = f.tenant_id JOIN assets a ON a.id = f.asset_id
WHERE t.slug = 'example-corp' AND f.status = 'resolved' AND f.pentest_campaign_id IS NULL AND f.resolved_at > now() - interval '25 days'
ON CONFLICT DO NOTHING;

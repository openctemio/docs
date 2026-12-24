-- "Do you still own these?" questions waiting for an answer (Assets > Needs
-- attention > Owner not confirmed). The platform asks once a day; this asks
-- now, for crown jewels and critical public assets that have an owner.

INSERT INTO asset_owner_confirmations (tenant_id, asset_id, state, requested_at, answered_at, answered_by, answer_note)
SELECT a.tenant_id, a.id,
  CASE WHEN a.name = 'payments-db' THEN 'disputed' ELSE 'due' END,
  now() - interval '3 days',
  CASE WHEN a.name = 'payments-db' THEN now() - interval '1 day' END,
  CASE WHEN a.name = 'payments-db' THEN (SELECT user_id FROM asset_owners o WHERE o.asset_id = a.id AND o.user_id IS NOT NULL LIMIT 1) END,
  CASE WHEN a.name = 'payments-db' THEN 'Moved to the platform team in November' ELSE '' END
FROM assets a JOIN tenants t ON t.id = a.tenant_id
WHERE t.slug = 'example-corp' AND a.status = 'active'
  AND (a.is_crown_jewel OR (a.exposure = 'public' AND a.criticality = 'critical'))
  AND EXISTS (SELECT 1 FROM asset_owners o WHERE o.asset_id = a.id)
ON CONFLICT (tenant_id, asset_id) DO NOTHING;
INSERT INTO asset_owner_confirmation_runs (tenant_id, last_run_at)
SELECT id, now() FROM tenants WHERE slug = 'example-corp'
ON CONFLICT (tenant_id) DO UPDATE SET last_run_at = now();

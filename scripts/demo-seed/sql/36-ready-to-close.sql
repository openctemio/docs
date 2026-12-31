-- Closes waiting in Findings > Ready to close.
--
-- A proposal is written when a covered scan no longer finds an issue and the
-- organization reviews closes first. No sensor runs in the demo, so this
-- records the proposals such a scan would have made for three nuclei
-- findings. Run after 30-history.sql (the evidence must be newer than the
-- findings' last sighting).

DO $$
DECLARE
  t_id uuid := (SELECT id FROM tenants WHERE slug = 'example-corp');
  s_id uuid;
BEGIN
  IF t_id IS NULL THEN RAISE EXCEPTION 'organization example-corp not found'; END IF;
  s_id := (SELECT id FROM scans WHERE tenant_id = t_id AND name = 'Daily perimeter' LIMIT 1);

  -- Review first, so the platform proposes rather than closes. Three web
  -- findings the pages name, then the ones whose fix is reported done.
  INSERT INTO finding_closure_proposals (tenant_id, finding_id, method, evidence, proposed_at, evidence_at)
  SELECT t_id, f.id, 'covered_scan',
         jsonb_build_object('scan_id', s_id, 'tool', f.tool_name, 'scanner', f.tool_name, 'observed_at',
           to_char((now() - f.n * interval '3 hours') AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'held', f.title LIKE 'Directory%'),
         now() - f.n * interval '3 hours' + interval '10 minutes', now() - f.n * interval '3 hours'
  FROM (SELECT f.*, row_number() OVER (ORDER BY f.status = 'fix_applied' DESC, md5(f.title)) AS n FROM findings f
        WHERE f.tenant_id = t_id AND f.severity <> 'info' AND f.tool_name IN ('nuclei', 'nessus') AND f.assigned_to IS NOT NULL
          AND (f.status = 'fix_applied' OR f.title LIKE 'Git Configuration%' OR f.title LIKE 'Open Redirect%' OR f.title LIKE 'Directory Listing%')
          AND f.status IN ('new', 'confirmed', 'in_progress', 'fix_applied')) f
  WHERE f.n <= 9
  ON CONFLICT DO NOTHING;
  -- The scan that proposed the close is newer than the last sighting.
  UPDATE findings f SET last_seen_at = p.evidence_at - interval '26 hours'
  FROM finding_closure_proposals p WHERE p.finding_id = f.id AND p.tenant_id = t_id AND p.state = 'pending';
END $$;

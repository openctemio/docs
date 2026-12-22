-- The run log of every finished demo task: what it sent to each host, when,
-- and the address it left from (a run's Run log tab and Scans > Was this us?).
--
-- A sensor reports it with its result; no sensor runs in the demo. Hosts are
-- the targets the run planned for the step, counts are derived from the
-- names, so a second run writes the same rows. Run after 20-scan-runs.sql.

DO $$
DECLARE
  t_id uuid := (SELECT id FROM tenants WHERE slug = 'example-corp');
BEGIN
  IF t_id IS NULL THEN RAISE EXCEPTION 'organization example-corp not found'; END IF;

  INSERT INTO scan_run_logs (tenant_id, command_id, scan_run_id, step_key, sensor_id, tool, tool_version,
    egress_via, seen_ip, checks, checks_total, hosts_total, started_at, completed_at, addrs_partial)
  SELECT t_id, c.id, s.scan_run_id, s.step_key, c.sensor_id, s.tool,
    CASE s.tool WHEN 'subfinder' THEN 'v2.16.0' WHEN 'dnsx' THEN '1.3.1' WHEN 'naabu' THEN '2.3.7' WHEN 'httpx' THEN '1.7.1'
                WHEN 'nuclei' THEN '3.4.10' WHEN 'katana' THEN '1.2.2' ELSE '' END,
    'direct', '203.0.113.5'::inet,
    CASE WHEN s.tool = 'nuclei' THEN ARRAY['CVE-2021-44228', 'CVE-2023-46604', 'git-config', 'graphql-introspection', 'open-redirect', 'tls-version'] ELSE '{}'::text[] END,
    CASE WHEN s.tool = 'nuclei' THEN 6 ELSE 0 END,
    0, c.started_at, c.completed_at, false
  FROM scan_run_steps s
  JOIN scan_runs r ON r.id = s.scan_run_id AND r.tenant_id = t_id
  JOIN commands c ON c.id = s.command_id
  WHERE c.completed_at IS NOT NULL
  ON CONFLICT (tenant_id, command_id) DO NOTHING;

  INSERT INTO scan_run_log_hosts (tenant_id, command_id, host, addrs, requests, connections, first_at, last_at,
    status_2xx, status_3xx, status_4xx, status_5xx, status_error, checks_total)
  SELECT t_id, h.command_id, h.host, COALESCE(h.addrs, '{}'), h.n, CASE WHEN h.web THEN greatest(1, h.n / 12) ELSE h.n END,
    h.started_at + interval '4 seconds' + h.k * interval '300 milliseconds',
    h.completed_at - interval '6 seconds' - h.k * interval '200 milliseconds',
    CASE WHEN h.web THEN h.n * 6 / 10 ELSE 0 END, CASE WHEN h.web THEN h.n / 10 ELSE 0 END,
    CASE WHEN h.web THEN h.n * 3 / 10 - 1 ELSE 0 END, CASE WHEN h.web THEN 1 ELSE 0 END, 0,
    CASE WHEN h.tool = 'nuclei' THEN 6 ELSE 0 END
  FROM (
    SELECT l.command_id, l.tool, l.started_at, l.completed_at, x.host, l.tool IN ('httpx', 'nuclei', 'katana') AS web, k.k,
      CASE l.tool WHEN 'subfinder' THEN 1 WHEN 'dnsx' THEN 4 WHEN 'naabu' THEN 1000 WHEN 'httpx' THEN 12 WHEN 'katana' THEN 180 + k.k ELSE 420 + k.k * 3 END AS n,
      (SELECT array_agg(DISTINCT ip.name::inet) FROM asset_relationships ar
         JOIN assets a ON a.id = ar.source_asset_id AND a.name = x.host AND a.tenant_id = t_id
         JOIN assets ip ON ip.id = ar.target_asset_id AND ip.asset_type = 'ip_address'
        WHERE ar.relationship_type = 'resolves_to') AS addrs
    FROM scan_run_logs l
    CROSS JOIN LATERAL (
      -- The host of a target key: no scheme, path or port.
      SELECT DISTINCT split_part(split_part(regexp_replace(t.target_key, '^https?://', ''), '/', 1), ':', 1) AS host
      FROM scan_run_targets t WHERE t.run_id = l.scan_run_id AND t.stage_key = l.step_key AND t.target_key !~ '/[0-9]+$'
    ) x
    CROSS JOIN LATERAL (SELECT ('x' || substr(md5(x.host || l.tool), 1, 4))::bit(16)::int % 60 AS k) k
    WHERE l.tenant_id = t_id AND x.host <> ''
  ) h
  ON CONFLICT DO NOTHING;

  UPDATE scan_run_logs l SET hosts_total = (SELECT count(*) FROM scan_run_log_hosts h WHERE h.tenant_id = l.tenant_id AND h.command_id = l.command_id)
  WHERE l.tenant_id = t_id;
END $$;

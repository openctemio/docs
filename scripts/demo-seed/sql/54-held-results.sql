-- Reports a sensor sent without a job, waiting for a person (Sensors > Held
-- results). No sensor runs in the demo, so the rows carry no payload: the
-- list is complete, but accepting one here would fail.

INSERT INTO sensor_result_quarantine (id, tenant_id, sensor_id, sensor_type, protocol, route, report_id, tool_name, reason,
  assets_count, findings_count, status, reviewed_by, reviewed_at, created_at)
SELECT md5('demo-held-' || v.n)::uuid, t.id, s.id, 'sensor', 'v2', 'results', 'demo-report-' || v.n, v.tool, 'unsolicited',
  v.assets, v.findings, v.status, CASE WHEN v.status <> 'pending' THEN u.id END, CASE WHEN v.status <> 'pending' THEN now() - interval '1 day' END,
  now() - v.age
FROM tenants t
JOIN users u ON u.email = 'alex@example.com'
JOIN (VALUES (1, 'dc-a-scanner-01', 'nuclei', 3, 5, 'pending', interval '35 minutes'),
             (2, 'edge-easm-01', 'httpx', 12, 0, 'pending', interval '4 hours'),
             (3, 'dc-a-scanner-01', 'trivy', 1, 9, 'accepted', interval '2 days')) AS v(n, sensor, tool, assets, findings, status, age) ON true
JOIN sensors s ON s.tenant_id = t.id AND s.name = v.sensor
WHERE t.slug = 'example-corp'
ON CONFLICT (id) DO NOTHING;

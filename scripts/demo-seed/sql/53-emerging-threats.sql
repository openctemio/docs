-- Emerging threats: alerts that are open now, and closed ones with each
-- closing reason (fixed, hosts removed, out of scope, no longer matches).
--
-- The open alerts are made by the platform itself: this only writes the
-- public events a vulnerability feed would have brought for CVEs the demo
-- findings name, and the planner opens the alerts within a minute or two.
-- The closed ones are written here; their CVEs match nothing in the demo, so
-- the planner leaves them alone.

INSERT INTO vuln_events (vuln_id, kind, at, source_at, detail)
SELECT v.cve, v.kind, now() - v.age, now() - v.age, '{}'::jsonb
FROM (VALUES ('CVE-2023-27997', 'kev_added', interval '5 hours'),
             ('CVE-2024-23897', 'kev_added', interval '1 day'),
             ('CVE-2023-46604', 'kev_added', interval '2 days'),
             ('CVE-2023-38408', 'epss_crossed', interval '2 days'),
             ('CVE-2021-23337', 'severity_up', interval '3 days'),
             ('CVE-2023-48795', 'epss_crossed', interval '4 days')) AS v(cve, kind, age)
WHERE NOT EXISTS (SELECT 1 FROM vuln_events e WHERE e.vuln_id = v.cve AND e.kind = v.kind);

WITH a AS (
  INSERT INTO threat_alerts (tenant_id, vuln_id, title, severity, level, tier, state, state_reason, state_changed_at, ets, ets_breakdown,
    in_kev, kev_ransomware, epss, confirmed_assets, internet_facing_assets, last_event_kind, source_at, event_at,
    notified_level, notified_tier, notified_at, planned_at, resolved_at, created_at, updated_at)
  SELECT t.id, v.cve, v.title, 'critical', v.level, 'confirmed', 'resolved', v.reason, now() - v.closed, v.score,
    '{"severity":25,"exploitation":40,"exposure":15,"freshness":10,"confidence":1,"total":90}'::jsonb,
    true, v.ransom, v.epss, 1, 1, 'kev_added', now() - v.opened, now() - v.opened,
    'immediate', 'confirmed', now() - v.opened, now() - v.closed, now() - v.closed, now() - v.opened, now() - v.closed
  FROM tenants t, (VALUES
    ('CVE-2023-4966',  'Citrix NetScaler ADC and Gateway session token disclosure', 'immediate', 'fixed',             90, true,  0.94, interval '16 days', interval '2 days'),
    ('CVE-2023-34362', 'Progress MOVEit Transfer SQL injection',                     'immediate', 'asset_gone',        90, true,  0.94, interval '20 days', interval '6 days'),
    ('CVE-2023-22515', 'Atlassian Confluence broken access control',                 'immediate', 'out_of_scope',      85, true,  0.94, interval '22 days', interval '9 days'),
    ('CVE-2024-3400',  'Palo Alto Networks PAN-OS GlobalProtect command injection',  'digest',    'no_longer_matches', 65, false, 0.94, interval '25 days', interval '11 days')
  ) AS v(cve, title, level, reason, score, ransom, epss, opened, closed)
  WHERE t.slug = 'example-corp'
  ON CONFLICT (tenant_id, vuln_id) DO NOTHING
  RETURNING id, tenant_id, vuln_id
)
INSERT INTO threat_alert_assets (tenant_id, alert_id, asset_id, match_kind, confidence, internet_facing, criticality, product, version_seen, host_key, first_seen_at)
SELECT a.tenant_id, a.id, s.id, 'confirmed', 95, true, COALESCE(s.criticality, ''), v.product, v.version, 'a:' || s.id, now() - interval '16 days'
FROM a
JOIN (VALUES ('CVE-2023-4966', 'vpn.example.net', 'NetScaler Gateway', '13.1-48.47'),
             ('CVE-2023-34362', 'legacy.example.net', 'MOVEit Transfer', '2023.0.0'),
             ('CVE-2023-22515', 'status.example.org', 'Confluence Data Center', '8.4.2'),
             ('CVE-2024-3400', 'vpn.example.net', 'PAN-OS', '11.1.0')) AS v(cve, asset, product, version) ON v.cve = a.vuln_id
JOIN assets s ON s.tenant_id = a.tenant_id AND s.name = v.asset;

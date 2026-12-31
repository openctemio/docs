-- Sensor state for the demo organization.
--
-- The seed pairs the sensors with the real sensor image's `pair` command,
-- which exits once approved: the sensors never run, so they never send a
-- heartbeat or a tool manifest. This sets what a running sensor would have
-- reported (the tool set of the published sensor image), so the console shows
-- them online and the scan workflows find a sensor for each step.

DROP TABLE IF EXISTS pg_temp.demo_tool;
CREATE TEMP TABLE demo_tool (kind text, name text, version text, capabilities text[], on_code boolean);
INSERT INTO demo_tool VALUES
  ('recon', 'subfinder', 'v2.17.0', '{discover.subdomains}', false),
  ('recon', 'dnsx', '1.3.1', '{resolve.dns,enumerate.subdomains}', false),
  ('recon', 'naabu', '2.6.1', '{scan.ports,discover.hosts}', false),
  ('recon', 'httpx', 'v1.12.0', '{probe.http,monitor.web_content}', false),
  ('scanner', 'nuclei', 'v3.11.1', '{vuln.templates,check.takeover}', false),
  ('scanner', 'nuclei-validate', '1.2.0', '{verify.finding}', false),
  ('recon', 'katana', 'v1.8.0', '{crawl.web}', false),
  ('recon', 'rdap', '1.0.0', '{lookup.rdap}', false),
  ('recon', 'asn', '1.0.0', '{lookup.asn}', false),
  ('recon', 'svcdetect', '1.0.0', '{detect.services}', false),
  ('recon', 'webguess', '1.0.0', '{enumerate.web_paths}', false),
  ('recon', 'webshot', '1.0.0', '{capture.screenshot}', false),
  ('scanner', 'opengrep', '1.31.0', '{sast.code}', true),
  ('scanner', 'trivy', '0.77.0', '{sca.deps,container.image,iac.misconfig,sbom.generate}', true),
  ('scanner', 'betterleaks', '1.10.1', '{secrets.code}', true);

-- One row per sensor: address, trust, workload and which tool set it has.
DROP TABLE IF EXISTS pg_temp.demo_sensor;
CREATE TEMP TABLE demo_sensor (name text, ip inet, trust text, code boolean, scans int, found int, jobs int, cpu numeric, mem numeric, up interval);
INSERT INTO demo_sensor VALUES
  ('dc-a-scanner-01',   '203.0.113.5',  'trusted', false, 412, 1286, 2, 34.5, 48.2, interval '12 days 4 hours'),
  ('dc-b-scanner-01',   '198.51.100.6', 'trusted', false, 268, 734,  1, 22.0, 41.7, interval '12 days 3 hours'),
  ('edge-easm-01',      '198.51.100.5', 'trusted', false, 351, 402,  1, 18.4, 36.9, interval '9 days 7 hours'),
  ('build-code-01',     '192.0.2.25',   'trusted', true,  597, 913,  1, 41.3, 57.5, interval '3 days 2 hours');

UPDATE sensors s
SET reported_tools        = t.tools,
    reported_tool_names   = t.names,
    reported_capabilities = t.names || t.caps,
    reported_os           = 'linux',
    reported_arch         = 'amd64',
    reported_at           = now(),
    version               = 'v0.46.0',
    sensor_product        = 'openctemio-sensor',
    protocol_version      = 2,
    protocol_seen_at      = now(),
    hostname              = s.name,
    ip_address            = d.ip,
    health                = 'online',
    status                = 'active',
    trust_level           = d.trust,
    config_health         = 'ok',
    last_seen_at          = now(),
    process_started_at    = now() - d.up,
    heartbeat_interval_seconds = 30,
    heartbeat_due_at      = now() + interval '30 days',
    current_jobs          = d.jobs,
    cpu_percent           = d.cpu,
    memory_percent        = d.mem,
    total_scans           = d.scans,
    total_findings        = d.found,
    metrics_updated_at    = now(),
    reported_local_policy = '{"state":"enforced","required":true}',
    local_policy_reported_at = now(),
    manifest_digest       = 'sha256:' || encode(sha256(convert_to('demo-manifest-' || s.name, 'UTF8')), 'hex'),
    manifest_at           = now(),
    manifest_source       = 'heartbeat',
    updated_at            = now()
FROM tenants tn, demo_sensor d
CROSS JOIN LATERAL (
  SELECT jsonb_agg(jsonb_build_object('kind', x.kind, 'name', x.name, 'version', x.version, 'installed', true, 'capabilities', to_jsonb(x.capabilities)) ORDER BY x.name) AS tools,
         array_agg(x.name ORDER BY x.name) AS names,
         (SELECT array_agg(DISTINCT c) FROM demo_tool y, unnest(y.capabilities) c WHERE y.on_code = d.code) || CASE WHEN d.code THEN '{}'::text[] ELSE '{net.confined}'::text[] END AS caps
  FROM demo_tool x WHERE x.on_code = d.code) t
WHERE tn.slug = 'example-corp' AND s.tenant_id = tn.id AND s.name = d.name;

-- What a sensor installed with the defaults reports about its own protection.
INSERT INTO sensor_manifests (sensor_id, tenant_id, digest, source, manifest)
SELECT s.id, s.tenant_id, s.manifest_digest, 'heartbeat',
  '{"posture":{"platform_tls":{"pin":"fingerprint"},"sandbox":{"mode":"required","sandboxed":true,"network_enforced":true},"jobs":{"signed":"required"}}}'
FROM sensors s JOIN tenants tn ON tn.id = s.tenant_id
WHERE tn.slug = 'example-corp' AND s.manifest_digest IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM sensor_manifests m WHERE m.sensor_id = s.id AND m.digest = s.manifest_digest);

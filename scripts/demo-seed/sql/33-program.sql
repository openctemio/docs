-- The program around the findings: CTEM cycles, business units and services,
-- compensating controls, control tests, scan windows, threat indicators and
-- compliance answers. Each has an API, but the values here (test results,
-- closed cycles, past dates) come from months of use. Run after 31-estate.sql.

DO $$
DECLARE
  t     uuid := (SELECT id FROM tenants WHERE slug = 'example-corp');
  alex  uuid := (SELECT id FROM users WHERE email = 'alex@example.com');
  sam   uuid := (SELECT id FROM users WHERE email = 'sam@example.com');
  casey uuid := (SELECT id FROM users WHERE email = 'casey@example.com');
BEGIN
  IF t IS NULL OR EXISTS (SELECT 1 FROM ctem_cycles WHERE tenant_id = t) THEN RETURN; END IF;

  INSERT INTO ctem_cycles (tenant_id, name, status, start_date, end_date, description, created_by, activated_at, closed_at, closed_by, charter) VALUES
    (t, 'Q1 2027: customer portal and shop', 'active', current_date - 20, current_date + 60, 'Everything a customer reaches, and the systems behind it.', alex, now() - interval '20 days', NULL, NULL,
      '{"objectives":["No critical finding older than 7 days on a crown jewel","Every internet-facing host scanned each day"]}'),
    (t, 'Q4 2026: remote access', 'closed', current_date - 112, current_date - 22, 'VPN gateways, mail and the hosts reached through them.', alex, now() - interval '112 days', now() - interval '22 days', alex, '{"objectives":["Replace the end-of-life gateways"]}'),
    (t, 'Q3 2026: payment systems', 'closed', current_date - 204, current_date - 114, 'Card payments, the order service and its databases.', alex, now() - interval '204 days', now() - interval '114 days', alex, '{}'),
    (t, 'Q2 2027: cloud accounts', 'planning', current_date + 61, current_date + 150, 'The AWS production account and the build pipeline.', alex, NULL, NULL, NULL, '{}');

  INSERT INTO business_units (id, tenant_id, name, description, owner_name, owner_email, criticality)
  SELECT gen_random_uuid(), t, v.* FROM (VALUES
    ('Online retail', 'The shop, orders and payments', 'Sam Sample', 'sam@example.com', 'critical'),
    ('Customer service', 'Portal, support site and wiki', 'Dana Sample', 'dana@example.com', 'high'),
    ('Corporate IT', 'Mail, VPN, domain controllers and workstations', 'Avery Example', 'avery@example.com', 'high'),
    ('Engineering', 'Repositories, build servers and registries', 'Robin Sample', 'robin@example.com', 'medium')) AS v(name, description, owner_name, owner_email, criticality);
  INSERT INTO business_unit_assets (id, tenant_id, business_unit_id, asset_id)
  SELECT gen_random_uuid(), t, b.id, a.id FROM business_units b JOIN assets a ON a.tenant_id = t AND
    a.name ~ CASE b.name WHEN 'Online retail' THEN 'shop|pay|order' WHEN 'Customer service' THEN 'portal|support|wiki|app\.example|api\.example'
                         WHEN 'Corporate IT' THEN '^(mail|vpn|dc-|files|ws-|gw-|exchange)' ELSE 'github|gitlab|build|registry|k8s' END
  WHERE b.tenant_id = t;

  INSERT INTO business_services (tenant_id, name, description, criticality, compliance_scope, handles_pii, handles_financial, availability_target, rpo_minutes, rto_minutes, owner_name, owner_email) VALUES
    (t, 'Card payments', 'Takes card payments for the shop', 'critical', '{PCI-DSS}', true, true, 99.95, 5, 30, 'Jamie Demo', 'jamie@example.com'),
    (t, 'Customer portal', 'Where customers sign in and see their orders', 'critical', '{PCI-DSS,GDPR}', true, true, 99.9, 15, 60, 'Sam Sample', 'sam@example.com'),
    (t, 'Online shop', 'Catalogue, cart and checkout', 'critical', '{PCI-DSS,GDPR}', true, true, 99.9, 15, 60, 'Dana Sample', 'dana@example.com'),
    (t, 'Order handling', 'Order service, warehouse messages and invoices', 'high', '{GDPR}', true, true, 99.5, 30, 120, 'Noor Sample', 'noor@example.com'),
    (t, 'Remote access', 'VPN for employees and suppliers', 'high', '{}', false, false, 99.5, 60, 240, 'Casey Placeholder', 'casey@example.com'),
    (t, 'Mail', 'Company mail and calendars', 'medium', '{GDPR}', true, false, 99.5, 60, 240, 'Avery Example', 'avery@example.com');
  INSERT INTO business_service_assets (tenant_id, service_id, asset_id, dependency_type)
  SELECT t, s.id, a.id, 'depends_on' FROM business_services s JOIN assets a ON a.tenant_id = t AND
    a.name ~ CASE s.name WHEN 'Card payments' THEN 'pay' WHEN 'Customer portal' THEN 'app\.example|api\.example|auth\.example|customer-portal|^web-0[1-4]'
      WHEN 'Online shop' THEN 'shop|198\.51\.100\.30|^cache-0[12]' WHEN 'Order handling' THEN 'order|billing|^app-0[1-4]'
      WHEN 'Remote access' THEN 'vpn|^gw-|198\.51\.100\.15' ELSE 'mail|exchange|203\.0\.113\.2[01]' END
  WHERE s.tenant_id = t AND a.asset_type <> 'certificate';

  INSERT INTO compensating_controls (tenant_id, name, description, control_type, status, reduction_factor, last_tested_at, test_result, expires_at, created_by) VALUES
    (t, 'Web application firewall in front of the shop', 'Blocks known injection patterns', 'runtime', 'active', 0.40, now() - interval '12 days', 'pass', now() + interval '160 days', alex),
    (t, 'Legacy network is separated', 'No route from the office network to legacy.example.net', 'segmentation', 'active', 0.30, now() - interval '35 days', 'partial', now() + interval '90 days', alex),
    (t, 'Second factor on the VPN', 'Sign-in needs an authenticator code', 'identity', 'active', 0.25, now() - interval '21 days', 'pass', now() + interval '200 days', alex);
  INSERT INTO compensating_control_assets (control_id, asset_id)
  SELECT c.id, a.id FROM compensating_controls c JOIN assets a ON a.tenant_id = t AND a.name = CASE WHEN c.name LIKE 'Web%' THEN 'shop.example.org' WHEN c.name LIKE 'Legacy%' THEN 'legacy.example.net' ELSE 'vpn.example.net' END
  WHERE c.tenant_id = t;

  INSERT INTO control_tests (id, tenant_id, name, framework, control_id, control_name, category, status, last_tested_at, last_tested_by, risk_level) VALUES
    (gen_random_uuid(), t, 'Logs of the web servers reach the SIEM', 'NIST CSF', 'DE.CM-1', 'Network monitoring', 'Detect', 'pass', now() - interval '9 days', sam, 'medium'),
    (gen_random_uuid(), t, 'Backups can be restored', 'NIST CSF', 'PR.IP-4', 'Backups', 'Protect', 'pass', now() - interval '30 days', casey, 'high'),
    (gen_random_uuid(), t, 'Administrators use a second factor', 'CIS Controls', '6.5', 'Administrative access', 'Protect', 'pass', now() - interval '16 days', casey, 'high'),
    (gen_random_uuid(), t, 'Leavers lose access within a day', 'CIS Controls', '6.2', 'Access revocation', 'Protect', 'fail', now() - interval '5 days', sam, 'medium');
  INSERT INTO attack_simulations (id, tenant_id, name, description, simulation_type, status, mitre_tactic, mitre_technique_id, mitre_technique_name, total_runs, last_run_at, last_result, detection_rate, prevention_rate, created_by) VALUES
    (gen_random_uuid(), t, 'Exploit a public web application', 'Log4Shell request against the test host', 'atomic', 'active', 'initial-access', 'T1190', 'Exploit Public-Facing Application', 6, now() - interval '3 days', 'detected', 0.83, 0.67, alex),
    (gen_random_uuid(), t, 'Password guessing on the VPN', 'Twenty sign-ins with a wrong password', 'atomic', 'active', 'credential-access', 'T1110', 'Brute Force', 4, now() - interval '8 days', 'prevented', 1.0, 1.0, alex);
  INSERT INTO scan_window_policies (id, tenant_id, name, description, kind, timezone, slots, created_by) VALUES
    (gen_random_uuid(), t, 'Shop: no scans in trading hours', '', 'blackout', 'Europe/London', '[{"days":[1,2,3,4,5],"start":"17:30","end":"20:00"}]', alex);
  INSERT INTO iocs (tenant_id, ioc_type, value, value_normalized, source, confidence) VALUES
    (t, 'ip', '198.51.100.77', '198.51.100.77', 'threat_feed', 85), (t, 'domain', 'login-example.net', 'login-example.net', 'manual', 70),
    (t, 'url', 'https://files.example.net/update.exe', 'https://files.example.net/update.exe', 'threat_feed', 60), (t, 'file_hash', repeat('ab', 32), repeat('ab', 32), 'manual', 90);
  INSERT INTO compliance_assessments (tenant_id, framework_id, control_id, status, priority, owner, assessed_by, assessed_at)
  SELECT t, framework_id, id, CASE WHEN h < 11 THEN 'implemented' WHEN h < 14 THEN 'partial' ELSE 'not_implemented' END, 'medium', 'Sam Sample', alex, now() - (h + 2) * interval '1 day'
  FROM (SELECT id, framework_id, ('x' || substr(md5(id::text), 1, 1))::bit(4)::int AS h FROM compliance_controls) c;
END $$;

-- Retests of web findings: the same request sent again after the fix.
INSERT INTO finding_retests (id, tenant_id, finding_id, asset_id, trigger, requested_by, status, outcome, prior_status, result_status, template_id, target, deadline_at, created_at, completed_at, reason_code, method, sensor_id)
SELECT gen_random_uuid(), f.tenant_id, f.id, f.asset_id, 'manual', f.assigned_to, 'completed',
  CASE WHEN n % 4 = 0 THEN 'still_vulnerable' ELSE 'confirmed_fixed' END, 'fix_applied', CASE WHEN n % 4 = 0 THEN 'in_progress' ELSE 'resolved' END,
  f.rule_id, COALESCE(a.name, ''), f.at + interval '1 hour', f.at, f.at + interval '2 minutes', CASE WHEN n % 4 = 0 THEN 'matched' ELSE 'not_matched' END, 'tool',
  (SELECT id FROM sensors WHERE tenant_id = f.tenant_id AND name = 'dc-a-scanner-01')
FROM (SELECT f.*, COALESCE(f.resolved_at, now() - interval '9 hours') AS at, row_number() OVER (ORDER BY f.title, f.id) AS n FROM findings f
      WHERE f.tenant_id = (SELECT id FROM tenants WHERE slug = 'example-corp') AND f.tool_name = 'nuclei' AND f.rule_id IS NOT NULL
        AND (f.verification = 'retest' OR f.status = 'in_progress')) f JOIN assets a ON a.id = f.asset_id
WHERE NOT EXISTS (SELECT 1 FROM finding_retests r WHERE r.finding_id = f.id);

-- What the running cycle looks at: the names and code of the portal and the shop.
INSERT INTO ctem_cycle_scope_snapshots (cycle_id, asset_id, included_at)
SELECT c.id, a.id, now() - interval '19 days' FROM ctem_cycles c JOIN assets a ON a.tenant_id = c.tenant_id
WHERE c.status = 'active' AND c.name LIKE '%customer portal and shop' AND a.name ~ '(shop|portal|app|www|api|auth|payments)' AND a.asset_type IN ('subdomain', 'web_application', 'application', 'api', 'host', 'repository', 'database')
  AND NOT EXISTS (SELECT 1 FROM ctem_cycle_scope_snapshots x WHERE x.cycle_id = c.id AND x.asset_id = a.id);

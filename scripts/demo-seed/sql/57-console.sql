-- Rows the platform console shows and a scratch stack does not make: two
-- platform sensors, sign-up events and requests waiting for a second
-- platform owner. The sensors carry no usable key: nothing can connect with
-- them.

INSERT INTO sensors (id, tenant_id, scope, name, type, description, status, health, api_key_hash, api_key_prefix, auth_kind, version, sensor_product,
  hostname, ip_address, region, protocol_version, reported_os, reported_arch, last_seen_at, heartbeat_interval_seconds, heartbeat_due_at, max_concurrent_jobs, created_at)
SELECT md5('demo-platform-' || v.name)::uuid, NULL, 'instance', v.name, 'sensor', '', 'active', 'online', 'demo-no-key-' || v.name, '', 'key_bound', 'v0.44.0',
  'openctemio-sensor', v.name, v.ip::inet, v.region, 2, 'linux', 'amd64', now(), 30, now() + interval '30 days', 5, now() - interval '20 days'
FROM (VALUES ('platform-eu-01', '203.0.113.200', 'eu-west'), ('platform-us-01', '203.0.113.201', 'us-east')) AS v(name, ip, region)
ON CONFLICT DO NOTHING;

INSERT INTO signup_events (kind, source, email_domain, ip_prefix, occurred_at)
SELECT v.kind, v.source, v.domain, v.net::cidr, now() - v.age
FROM (VALUES ('account_created', 'invitation', 'example.com', '192.0.2.0/24', interval '2 hours'),
             ('access_requested', 'email', 'example.net', '198.51.100.0/24', interval '1 day'),
             ('account_created', 'email', 'example.org', '203.0.113.0/24', interval '3 days')) AS v(kind, source, domain, net, age)
WHERE NOT EXISTS (SELECT 1 FROM signup_events WHERE kind = 'access_requested');

INSERT INTO admin_approvals (id, action, target, target_label, reason, requested_by, requested_at, expires_at, decided_by, decided_at, decision, decision_note)
SELECT md5('demo-approval-1')::uuid, 'user.reset_mfa', u.id::text, u.email, 'Lost phone, identity checked on a call (ticket OPS-2207)', m.id, now() - interval '40 minutes',
  now() + interval '23 hours', NULL::uuid, NULL::timestamptz, NULL, ''
FROM admin_users m, users u WHERE m.email = 'morgan.ops@example.com' AND u.email = 'sam@example.com'
ON CONFLICT DO NOTHING;

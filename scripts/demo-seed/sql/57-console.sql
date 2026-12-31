-- Rows the platform console shows and a scratch stack does not make: two
-- platform sensors, sign-up events and requests waiting for a second
-- platform owner. The sensors carry no usable key: nothing can connect with
-- them.

INSERT INTO sensors (id, tenant_id, scope, name, type, description, status, health, api_key_hash, api_key_prefix, auth_kind, version, sensor_product,
  hostname, ip_address, region, protocol_version, reported_os, reported_arch, last_seen_at, heartbeat_interval_seconds, heartbeat_due_at, max_concurrent_jobs, created_at)
SELECT md5('demo-platform-' || v.name)::uuid, NULL, 'instance', v.name, 'sensor', '', 'active', 'online', 'demo-no-key-' || v.name, '', 'key_bound', 'v0.46.0',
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

-- More organizations, as a provider or a group with several companies has.
CREATE TEMP TABLE org (n int, name text, slug text, description text, owner text, owner_email text, members int, age interval);
INSERT INTO org VALUES
  (1, 'Example Retail', 'example-retail', 'Stores and the warehouse', 'Nora Sample', 'nora@retail.example.com', 14, interval '310 days'),
  (2, 'Example Logistics', 'example-logistics', 'Transport and tracking', 'Omar Example', 'omar@logistics.example.com', 9, interval '260 days'),
  (3, 'Example Health', 'example-health', 'Clinics and the patient portal', 'Hana Demo', 'hana@health.example.org', 11, interval '190 days'),
  (4, 'Example Energy', 'example-energy', 'Metering and billing', 'Eli Placeholder', 'eli@energy.example.net', 7, interval '120 days'),
  (5, 'Example Media', 'example-media', 'Publishing', 'Mina Sample', 'mina@media.example.org', 5, interval '64 days'),
  (6, 'Example Academy', 'example-academy', 'Courses and training', 'Leo Example', 'leo@academy.example.org', 4, interval '21 days');
INSERT INTO tenants (id, name, slug, description, created_at, active_since)
SELECT md5('demo-org-' || slug)::uuid, name, slug, description, now() - age, now() - age FROM org ON CONFLICT DO NOTHING;
INSERT INTO users (id, email, name, status, auth_provider, email_verified, last_login_at, created_at)
SELECT md5('demo-user-' || slug || i)::uuid, CASE WHEN i = 1 THEN owner_email ELSE 'member' || i || '@' || split_part(owner_email, '@', 2) END,
  CASE WHEN i = 1 THEN owner ELSE 'Member ' || i END, 'active', 'local', true, now() - (n * 3 + i * 5) * interval '1 hour', now() - age
FROM org, generate_series(1, members) AS i ON CONFLICT DO NOTHING;
INSERT INTO tenant_members (user_id, tenant_id, role, joined_at)
SELECT md5('demo-user-' || slug || i)::uuid, md5('demo-org-' || slug)::uuid, CASE WHEN i = 1 THEN 'owner' WHEN i < 4 THEN 'admin' ELSE 'member' END, now() - age
FROM org, generate_series(1, members) AS i ON CONFLICT DO NOTHING;
INSERT INTO user_roles (user_id, tenant_id, role_id)
SELECT m.user_id, m.tenant_id, r.id FROM tenant_members m JOIN org ON m.tenant_id = md5('demo-org-' || org.slug)::uuid JOIN roles r ON r.slug = m.role AND r.tenant_id IS NULL
ON CONFLICT DO NOTHING;

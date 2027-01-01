-- What the last week brought: names that joined the inventory, names somebody
-- still has to decide on, and the repositories of the CI connections, most of
-- them approved. Can run again.

UPDATE assets a SET created_at = v.at, first_seen = v.at, discovered_at = v.at
FROM (VALUES ('auth.example.com', now() - interval '1 day'), ('staging.example.com', now() - interval '3 days'), ('support.example.com', now() - interval '5 days'),
             ('careers.example.com', now() - interval '6 days')) AS v(name, at), tenants t
WHERE t.slug = 'example-corp' AND a.tenant_id = t.id AND a.name = v.name;

INSERT INTO assets (id, tenant_id, name, asset_type, criticality, status, scope, exposure, created_at, first_seen, last_seen, discovered_at)
SELECT md5('demo-new-' || v.name)::uuid, t.id, v.name, v.kind, 'medium', 'active', 'external', 'public', now() - v.age, now() - v.age, now() - interval '2 hours', now() - v.age
FROM (VALUES ('beta.example.net', 'subdomain', interval '2 days'), ('m.example.com', 'subdomain', interval '30 hours'), ('old-shop.example.org', 'subdomain', interval '4 days'),
             ('example-corp-jobs.example', 'domain', interval '5 days'), ('files.example.net', 'subdomain', interval '9 hours')) AS v(name, kind, age), tenants t
WHERE t.slug = 'example-corp' ON CONFLICT DO NOTHING;
INSERT INTO asset_attributions (asset_id, tenant_id, state, confidence, reason)
SELECT a.id, a.tenant_id, CASE WHEN a.name = 'example-corp-jobs.example' THEN 'candidate' ELSE 'needs_review' END, CASE WHEN a.name = 'example-corp-jobs.example' THEN 40 ELSE 70 END,
  CASE WHEN a.name = 'example-corp-jobs.example' THEN 'The certificate names Example Corp' ELSE 'A name under a domain of the organization' END
FROM assets a WHERE a.id IN (SELECT md5('demo-new-' || n)::uuid FROM unnest(ARRAY['beta.example.net', 'm.example.com', 'old-shop.example.org', 'example-corp-jobs.example', 'files.example.net']) n)
ON CONFLICT DO NOTHING;

UPDATE scope_targets s SET status = 'active', approved_at = now() - interval '12 days', created_at = now() - interval '13 days'
FROM tenants t WHERE t.slug = 'example-corp' AND s.tenant_id = t.id AND s.target_type = 'repository' AND s.status = 'pending';
INSERT INTO scope_targets (id, tenant_id, target_type, pattern, description, reason, status, approvals_required, created_at)
SELECT md5('demo-ask-' || v.pattern)::uuid, t.id, v.kind, v.pattern, v.reason, v.reason, 'pending', 1, now() - v.age
FROM (VALUES ('domain', 'example-corp-jobs.example', 'Careers site run by the people team', interval '5 hours'),
             ('subdomain', 'beta.example.net', 'Preview of the new shop', interval '2 days'),
             ('cidr', '198.51.100.64/27', 'New office network in the north', interval '3 days')) AS v(kind, pattern, reason, age), tenants t
WHERE t.slug = 'example-corp' ON CONFLICT DO NOTHING;
-- Other people ask, so the owner can approve.
UPDATE scope_targets s SET created_by = u.id::text, created_at = CASE WHEN s.target_type = 'cloud_account' THEN now() - interval '26 hours' ELSE s.created_at END FROM users u, tenants t
WHERE t.slug = 'example-corp' AND s.tenant_id = t.id AND s.status = 'pending'
  AND u.email = CASE WHEN s.target_type IN ('domain', 'cidr') THEN 'sam@example.com' ELSE 'casey@example.com' END;

-- The DNS records of the public names, as a sensor reports them.
UPDATE assets a SET properties = COALESCE(a.properties, '{}'::jsonb) || jsonb_build_object('dns_records', jsonb_build_array(
    jsonb_build_object('type', 'A', 'name', a.name, 'value', '203.0.113.' || (10 + ('x' || substr(md5(a.name), 1, 4))::bit(16)::int % 60), 'ttl', 300),
    jsonb_build_object('type', 'AAAA', 'name', a.name, 'value', '2001:db8:10::' || substr(md5(a.name), 1, 3), 'ttl', 300),
    jsonb_build_object('type', 'CAA', 'name', a.name, 'value', '0 issue "letsencrypt.org"', 'ttl', 3600)))
FROM tenants t WHERE t.slug = 'example-corp' AND a.tenant_id = t.id AND a.asset_type IN ('subdomain', 'domain');

-- The internal zone holds the servers inside; the sensor at the edge has its own.
INSERT INTO assets (id, tenant_id, name, asset_type, criticality, status, scope, exposure, created_at, first_seen, last_seen, discovered_at)
SELECT md5('demo-address-' || v.name)::uuid, t.id, v.name, 'ip_address', 'high', 'active', 'internal', 'private', now() - interval '70 days', now() - interval '70 days', now() - interval '5 hours', now() - interval '70 days'
FROM unnest(ARRAY['192.0.2.21', '192.0.2.22', '192.0.2.31', '192.0.2.40']) AS v(name), tenants t WHERE t.slug = 'example-corp' ON CONFLICT DO NOTHING;
INSERT INTO scan_zones (id, tenant_id, name, description, ranges, created_at)
SELECT md5('demo-zone-perimeter')::uuid, t.id, 'Perimeter', 'Public addresses, scanned from outside', ARRAY['203.0.113.0/24', '198.51.100.0/24']::cidr[], now() - interval '60 days'
FROM tenants t WHERE t.slug = 'example-corp' ON CONFLICT DO NOTHING;
UPDATE scan_zone_sensors m SET zone_id = z.id FROM scan_zones z, sensors s
WHERE z.id = md5('demo-zone-perimeter')::uuid AND s.id = m.sensor_id AND s.name = 'edge-easm-01' AND m.tenant_id = z.tenant_id;

-- An imported content catalog, and small things a used installation has: when
-- people joined and were last here, who has a second factor, when a key was
-- last used. Nothing here can be installed or signs anything in. Can run again.

DELETE FROM content_packages WHERE id = ANY (SELECT md5('demo-package-' || package_id || version)::uuid FROM content_packages);
INSERT INTO content_packages (id, tenant_id, package_id, version, type, origin, title, manifest, manifest_raw, manifest_digest, artifact_media_type, artifact_digest, artifact_size,
  statement, publisher_signature, publisher_identity, publisher_issuer, publisher_signed_at, tier, service_use, created_at)
SELECT md5('demo-package-' || v.id || v.version)::uuid, NULL, v.id, v.version, v.type, 'catalog', v.title, m.j, convert_to(m.j::text, 'UTF8'), 'sha256:' || encode(sha256(convert_to(m.j::text, 'UTF8')), 'hex'),
  'application/vnd.openctem.content.v1.tar+gzip', 'sha256:' || encode(sha256(convert_to(v.id || v.version, 'UTF8')), 'hex'), v.size, '\x7b7d'::bytea, '\x00'::bytea,
  'https://github.com/openctemio/content/.github/workflows/publish.yml', 'https://token.actions.githubusercontent.com', now() - v.age, v.tier, true, now() - interval '2 days'
FROM (VALUES
  ('openctem/web-exposure-templates', '2026.12.4', 'templates', 'Web exposure templates', 'Checks for exposed admin pages, backups and configuration files.', 1840221, interval '9 days', 'T1'),
  ('openctem/kev-templates', '2026.12.6', 'templates', 'Known exploited vulnerabilities', 'Checks for entries of the CISA KEV catalog that can be tested from outside.', 922310, interval '5 days', 'T1'),
  ('openctem/code-rules-core', '2026.11.2', 'rules', 'Code rules, core set', 'Rules for injection, unsafe deserialization and weak cryptography in nine languages.', 640118, interval '33 days', 'T0'),
  ('openctem/infrastructure-rules', '2026.12.1', 'rules', 'Infrastructure as code rules', 'Rules for Terraform, Kubernetes and Dockerfiles.', 388402, interval '24 days', 'T0'),
  ('openctem/dns-wordlist-small', '2026.10.1', 'wordlists', 'Subdomain names, small', 'The 5,000 most common host names.', 41230, interval '64 days', 'T0'),
  ('openctem/perimeter-profile', '2026.12.2', 'profiles', 'Perimeter scan profile', 'Ports, speed and tools for a daily look at public addresses.', 8204, interval '18 days', 'T1'),
  ('openctem/pentest-report-template', '2026.9.3', 'report-templates', 'Penetration test report', 'Cover, summary, findings and retest results.', 212870, interval '88 days', 'T0')
) AS v(id, version, type, title, description, size, age, tier)
CROSS JOIN LATERAL (SELECT jsonb_strip_nulls(jsonb_build_object('apiVersion', 'openctem.io/package/v1', 'id', v.id, 'version', v.version, 'type', v.type, 'title', v.title, 'summary', v.description,
    'content_kind', CASE v.type WHEN 'rules' THEN 'semgrep-rules' WHEN 'templates' THEN 'nuclei-templates' WHEN 'wordlists' THEN 'wordlist' END,
    'artifact', jsonb_build_object('media_type', 'application/gzip', 'digest', 'sha256:' || encode(sha256(convert_to(v.id || v.version, 'UTF8')), 'hex'), 'size', v.size),
    'compatibility', jsonb_build_object('platform', '>=0.30.0'),
    'permissions', jsonb_build_object('tier', v.tier, 'side_effects', 'none', 'network', CASE WHEN v.tier = 'T0' THEN 'none' ELSE 'targets-only' END),
    'license', jsonb_build_object('spdx', 'Apache-2.0', 'service_use', true, 'redistribution', true),
    'provenance', jsonb_build_object('source_repository', 'https://github.com/openctemio/content', 'source_revision', encode(sha256(convert_to(v.id || v.version, 'UTF8')), 'hex'),
      'build_identity', 'https://github.com/openctemio/content/.github/workflows/publish.yml@refs/tags/v' || v.version, 'build_issuer', 'https://token.actions.githubusercontent.com'))) AS j) m
ON CONFLICT DO NOTHING;
INSERT INTO content_catalog_trust (id) VALUES (1) ON CONFLICT DO NOTHING;
UPDATE content_catalog_trust SET keyset_version = 3, index_sequence = 41, index_digest = 'sha256:' || encode(sha256('demo-index'::bytea), 'hex'), index_expires_at = now() + interval '26 days',
  revocations_sequence = 12, revocations_digest = 'sha256:' || encode(sha256('demo-revocations'::bytea), 'hex'), revocations_issued_at = now() - interval '2 days', revocations_expires_at = now() + interval '12 days', imported_at = now() - interval '2 days'
WHERE id = 1;

UPDATE tenant_members m SET joined_at = now() - (30 + ('x' || substr(md5(u.email), 1, 4))::bit(16)::int % 400) * interval '1 day'
FROM users u, tenants t WHERE u.id = m.user_id AND t.id = m.tenant_id AND t.slug = 'example-corp' AND m.joined_at > now() - interval '2 days';
UPDATE users u SET last_login_at = now() - (('x' || substr(md5(u.email), 5, 4))::bit(16)::int % 190) * interval '1 hour'
FROM tenant_members m, tenants t WHERE u.id = m.user_id AND t.id = m.tenant_id AND t.slug = 'example-corp' AND u.last_login_at IS NULL AND u.email !~ '^(riley|drew)@';
INSERT INTO user_mfa (user_id, enabled, enabled_at)
SELECT u.id, true, now() - interval '60 days' FROM users u WHERE u.email ~ '^(avery|casey|dana|jamie|noor|linh)@example\.com$'
  OR (u.email ~ '@(academy|media|energy|health|logistics|retail)\.' AND u.status = 'active' AND ('x' || substr(md5(u.email), 1, 2))::bit(8)::int % 5 < 3) ON CONFLICT DO NOTHING;
UPDATE api_keys SET last_used_at = now() - CASE WHEN name LIKE 'SIEM%' THEN interval '6 minutes' ELSE interval '9 hours' END, use_count = 2140, created_at = now() - interval '40 days' WHERE last_used_at IS NULL;
-- An account is as old as the first membership, an organization older than its people.
UPDATE users u SET created_at = m.at FROM (SELECT user_id, min(joined_at) AS at FROM tenant_members GROUP BY user_id) m WHERE m.user_id = u.id AND m.at < u.created_at;
UPDATE tenants SET created_at = now() - CASE slug WHEN 'example-corp' THEN interval '460 days' ELSE interval '35 days' END
WHERE slug IN ('example-corp', 'example-labs') AND created_at > now() - interval '2 days';

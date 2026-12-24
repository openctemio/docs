-- Watched web pages and the changes a second check would have found
-- (Attack surface > Page changes). Nothing is fetched on a scratch stack.

DO $$
DECLARE
  t_id  uuid := (SELECT id FROM tenants WHERE slug = 'example-corp');
  owner uuid := (SELECT id FROM users WHERE email = 'alex@example.com');
BEGIN
  IF t_id IS NULL THEN RAISE EXCEPTION 'organization example-corp not found'; END IF;

  INSERT INTO web_watches (id, tenant_id, asset_id, url, mode, source, cadence_hours, state, last_fetched_at, last_status, last_changed_at, next_due_at, created_by, created_at)
  SELECT md5('demo-watch-' || v.url)::uuid, t_id, a.id, v.url, v.mode, 'manual', 24, 'ok', now() - interval '3 hours', 200, now() - v.changed, now() + interval '21 hours', owner, now() - interval '30 days'
  FROM (VALUES ('https://shop.example.org', 'https://shop.example.org/checkout', 'js', interval '3 hours'),
               ('https://app.example.com', 'https://app.example.com/login', 'full', interval '4 days')) AS v(asset, url, mode, changed)
  JOIN assets a ON a.tenant_id = t_id AND a.name = v.asset
  ON CONFLICT DO NOTHING;

  INSERT INTO web_changes (id, tenant_id, watch_id, asset_id, detected_at, severity, summary, diff)
  SELECT md5('demo-change-' || v.url || v.n)::uuid, t_id, w.id, w.asset_id, now() - v.age, v.severity, v.summary::jsonb, v.diff::jsonb
  FROM (VALUES
    (1, 'https://shop.example.org/checkout', interval '3 hours', 'high',
     '{"scripts_added":1,"scripts_removed":0,"third_party_added":1,"new_third_party_hosts":1,"content_changed":true,"urls_added":1,"urls_removed":0,"lines_added":0}',
     '{"kind":"html","scripts_added":[{"src":"https://cdn.example.net/widget.js","id":"https://cdn.example.net/widget.js","host":"cdn.example.net","third_party":true}],"new_third_party_hosts":["cdn.example.net"],"size_from":48210,"size_to":48377,"urls_added":["https://cdn.example.net/widget.js"]}'),
    (2, 'https://app.example.com/login', interval '4 days', 'low',
     '{"scripts_added":1,"scripts_removed":1,"third_party_added":0,"new_third_party_hosts":0,"content_changed":true,"urls_added":0,"urls_removed":0,"lines_added":2}',
     '{"kind":"html","scripts_added":[{"src":"https://app.example.com/static/main.8f2c.js","id":"https://app.example.com/static/main.js","host":"app.example.com"}],"scripts_removed":[{"src":"https://app.example.com/static/main.41ab.js","id":"https://app.example.com/static/main.js","host":"app.example.com"}],"size_from":21904,"size_to":22018,"lines_added":["Sign in with your company account","Need help? Contact support"]}')
  ) AS v(n, url, age, severity, summary, diff)
  JOIN web_watches w ON w.tenant_id = t_id AND w.url = v.url
  ON CONFLICT DO NOTHING;
END $$;

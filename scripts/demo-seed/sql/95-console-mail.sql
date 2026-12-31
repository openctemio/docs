-- The mail server and the alert webhook of a healthy installation, with their
-- last results. Run before the console pictures and turned off after them (see
-- capture-screenshots.ts): the scratch stack can reach neither, and with a mail
-- server set the API sends set-password links instead of returning them.

INSERT INTO platform_settings (key, value, source) VALUES
  ('email.smtp', '{"enabled": true, "host": "mail.example.com", "port": 587, "username": "openctem", "from": "openctem@example.com", "from_name": "OpenCTEM", "starttls": true}', 'console'),
  ('alerts.webhook', '{"enabled": true, "url_encrypted": "demo", "url_host": "alerts.example.com", "address_version": 1}', 'console'),
  ('alerts.destinations', '{}', 'console')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, version = platform_settings.version + 1, updated_at = now();

UPDATE platform_settings SET value = jsonb_build_object(
  'email', jsonb_build_object('address', left(encode(sha256('mail.example.com|587|openctem|openctem@example.com'), 'hex'), 16), 'accepted', true, 'seen', true,
    'seen_at', to_char(now() - interval '19 days', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'last_test', jsonb_build_object('at', to_char(now() - interval '19 days 4 minutes', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'code', 'accepted'),
    'last_message', jsonb_build_object('at', to_char(now() - interval '2 days 3 hours', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'code', 'accepted')),
  'webhook', jsonb_build_object('address', 'v1', 'accepted', true, 'seen', true,
    'seen_at', to_char(now() - interval '30 hours', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'last_test', jsonb_build_object('at', to_char(now() - interval '30 hours 2 minutes', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'code', 'accepted')))
WHERE key = 'alerts.destinations';

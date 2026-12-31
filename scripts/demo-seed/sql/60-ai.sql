-- AI on, as an organization that has used it for a while: a finished AI check
-- of open findings, one triage result and one answered question. No model is
-- called: the connection names an address that does not exist, and the texts
-- are what a model says about the demo findings.

\set ON_ERROR_STOP on
SELECT id AS t FROM tenants WHERE slug = 'example-corp' \gset
SELECT id AS alex FROM users WHERE email = 'alex@example.com' \gset
SELECT id AS sam FROM users WHERE email = 'sam@example.com' \gset
\set check a1c00000-0000-4000-8000-000000000001

INSERT INTO platform_settings (key, value)
VALUES ('ai.platform', '{"enabled":true,"provider":"openai_compatible","model":"example-model","base_url":"https://llm.example.com/v1"}')
ON CONFLICT (key) DO UPDATE SET value = excluded.value;
INSERT INTO tenant_ai_settings (tenant_id, source, enabled_at, enabled_by)
VALUES (:'t', 'platform', now() - interval '40 days', 'alex@example.com')
ON CONFLICT (tenant_id) DO UPDATE SET enabled_at = excluded.enabled_at, source = 'platform';

DELETE FROM ai_checks WHERE id = :'check';
DELETE FROM ai_triage_results WHERE tenant_id = :'t';
DELETE FROM ai_assistant_conversations WHERE tenant_id = :'t';

INSERT INTO ai_checks (id, tenant_id, started_by, state, level, connection, model, sends, kinds, limit_tokens, used_tokens, created_at, lined_up_at, started_at, ended_at, first_seen)
VALUES (:'check', :'t', :'alex', 'done', 'prepare', 'platform', 'example-model', 'masked', '{web,network,code,dependencies,infrastructure_code,secrets}',
  500000, 318400, now() - interval '5 hours', now() - interval '5 hours', now() - interval '5 hours', now() - interval '3 hours', true);

-- What the answer says, by the title of the finding. The rest is real.
CREATE TEMP TABLE say (pattern text, verdict text, text_ text);
INSERT INTO say VALUES
  ('SSL Certificate Cannot Be Trusted%', 'likely_false_positive', 'The certificate is signed by the internal authority of the organization, which the scanner does not know.'),
  ('ICMP Timestamp%', 'likely_false_positive', 'The answer holds only the time of the host. Nothing in the output shows a weakness.'),
  ('Cookies Without%', 'likely_false_positive', 'The cookie only keeps the language of the page. It holds no session.'),
  ('Server Version Disclosure%', 'likely_false_positive', 'The version in the header has no known vulnerability of its own.'),
  ('SSH Weak MAC%', 'likely_false_positive', 'The weak algorithms are offered, but every client in the log chose a strong one.'),
  ('curl 7.69%', 'cannot_tell', 'The version is affected, but the output does not show whether a SOCKS5 proxy is used.'),
  ('SMB Signing%', 'cannot_tell', 'The output does not show whether the group policy covers this host.'),
  ('OpenSSH < 9.8p1%', 'real', 'The banner shows OpenSSH 8.9p1. The fix is in 9.8p1.'),
  ('Apache 2.4.x < 2.4.56%', 'real', 'The server reports Apache 2.4.52 and uses mod_proxy.'),
  ('Apache 2.4.x < 2.4.60%', 'real', 'The server reports Apache 2.4.57. The fix is in 2.4.60.'),
  ('Linux Kernel nf_tables%', 'real', 'The running kernel is older than the fixed one.'),
  ('PostgreSQL 15.x%', 'real', 'The server answers with version 15.4. The fix is in 15.6.'),
  ('Apache Tomcat 9.0.x%', 'real', 'The error page shows Tomcat 9.0.71. The fix is in 9.0.86.'),
  ('Reflected Cross-Site%', 'real', 'The response repeats the script without encoding it.'),
  ('CORS Policy%', 'real', 'The response allows an unknown origin together with credentials.'),
  ('HSTS Missing%', 'real', 'The response has no Strict-Transport-Security header.'),
  ('%', 'real', 'The recorded output shows the affected version.');

CREATE TEMP TABLE pick AS
SELECT f.id, f.tool_name, COALESCE(f.rule_id, '') AS rule, f.severity, f.title, s.verdict, s.text_, gen_random_uuid() AS run, gen_random_uuid() AS q,
  row_number() OVER (ORDER BY s.verdict DESC, f.title, f.id) AS n,
  CASE f.tool_name WHEN 'nessus' THEN 'network' WHEN 'nuclei' THEN 'web' WHEN 'opengrep' THEN 'code' WHEN 'semgrep' THEN 'code'
    ELSE CASE WHEN f.rule_id LIKE 'AVD%' THEN 'infrastructure_code' WHEN f.rule_id LIKE 'CVE%' THEN 'dependencies' ELSE 'secrets' END END AS kind
FROM findings f
JOIN LATERAL (SELECT * FROM say WHERE f.title LIKE say.pattern ORDER BY length(say.pattern) DESC LIMIT 1) s ON true
WHERE f.tenant_id = :'t' AND f.status IN ('new', 'confirmed', 'in_review') AND f.pentest_campaign_id IS NULL AND f.severity <> 'info'
  AND NOT EXISTS (SELECT 1 FROM finding_status_approvals a WHERE a.finding_id = f.id AND a.status = 'pending');

INSERT INTO ai_triage_results (id, tenant_id, finding_id, triage_type, requested_by, requested_at, status, started_at, completed_at, llm_provider, llm_model, prompt_tokens, completion_tokens, severity_assessment, analysis_summary, connection)
SELECT run, :'t', id, 'check', :'alex', now() - interval '5 hours', 'completed', now() - interval '4 hours', now() - interval '4 hours', 'openai_compatible', 'example-model', 2100, 240, severity, text_, 'platform' FROM pick;
INSERT INTO ai_triage_verdicts (run_id, tenant_id, verdict, why, reasons)
SELECT run, :'t', verdict, CASE WHEN verdict = 'cannot_tell' THEN 'model' END, jsonb_build_array(jsonb_build_object('text', text_, 'quote', '', 'field', 'description', 'from', 0, 'to', 0)) FROM pick;
INSERT INTO ai_check_questions (id, check_id, tenant_id, key, place, in_trial, state, run_id, tokens, outcome, ended_at)
SELECT q, :'check', :'t', q::text, n, n <= 6, 'answered', run, 2340, 'answered', now() - interval '4 hours' FROM pick;
INSERT INTO ai_check_findings (check_id, finding_id, tenant_id, question_id, kind, tool, check_name, in_trial, run_id, verdict, why, answered_at)
SELECT :'check', id, :'t', q, kind, tool_name, title, n <= 6, run, verdict, CASE WHEN verdict = 'cannot_tell' THEN 'model' END, now() - interval '4 hours' FROM pick;
INSERT INTO ai_check_judgements (check_id, finding_id, tenant_id, judgement, person)
SELECT :'check', id, :'t', verdict, :'alex' FROM pick WHERE n <= 6;

-- One triage of a code finding, with the facts a person decides on.
UPDATE findings SET assigned_to = :'sam', reviewer_id = :'alex', reviewer_at = now() - interval '2 days'
WHERE tenant_id = :'t' AND title LIKE 'Tainted SQL string%' AND file_path = 'src/routes/orders.ts';
INSERT INTO ai_triage_results (tenant_id, finding_id, triage_type, requested_by, status, started_at, completed_at, llm_provider, llm_model, severity_assessment, exploitability, false_positive_likelihood, metadata, analysis_summary)
SELECT :'t', id, 'quick', :'alex', 'completed', now() - interval '2 minutes', now() - interval '1 minute', 'openai_compatible', 'example-model', 'critical', 'high', 0.05, '{"input_hash": "facts2:demo"}',
  'The value of req.query.customer reaches the SQL text without a check or a parameter. Anyone who can open the order list can change the query and read other customers'' orders. Use a parameter for the customer, and check that the order list belongs to the person who asks.'
FROM findings WHERE tenant_id = :'t' AND title LIKE 'Tainted SQL string%' AND file_path = 'src/routes/orders.ts';

-- One question to the assistant, asked beside the findings list.
WITH c AS (
  INSERT INTO ai_assistant_conversations (id, tenant_id, user_id, title, created_at, updated_at, expires_at)
  VALUES ('a1c00000-0000-4000-8000-000000000002', :'t', :'alex', 'What should we fix first this week?', now() - interval '4 minutes', now() - interval '3 minutes', now() + interval '29 days') RETURNING id
), top AS (
  SELECT f.*, a.name AS asset, row_number() OVER (ORDER BY f.is_in_kev DESC, f.cvss_score DESC NULLS LAST, f.title) AS n
  FROM (SELECT DISTINCT ON (title) * FROM findings WHERE tenant_id = :'t' AND severity = 'critical' AND status IN ('confirmed', 'in_progress') AND pentest_campaign_id IS NULL AND tool_name = 'nessus' ORDER BY title, id) f JOIN assets a ON a.id = f.asset_id
), three AS (SELECT * FROM top WHERE n <= 3), q AS (
  INSERT INTO ai_assistant_messages (id, conversation_id, tenant_id, user_id, role, content, created_at, page)
  SELECT gen_random_uuid(), id, :'t', :'alex', 'user', 'What should we fix first this week?', now() - interval '4 minutes', '' FROM c)
INSERT INTO ai_assistant_messages (id, conversation_id, tenant_id, user_id, role, content, citations, steps, provider, model, created_at)
SELECT gen_random_uuid(), (SELECT id FROM c), :'t', :'alex', 'assistant',
  'Start with these three. Each is critical and on a system that others depend on:' || E'\n\n'
  || string_agg(n || '. **' || title || '** on ' || asset || ' [[finding:' || id || ']]', E'\n' ORDER BY n),
  jsonb_agg(jsonb_build_object('type', 'finding', 'id', id, 'label', title, 'href', '/findings/' || id, 'severity', severity, 'asset', asset, 'row', true) ORDER BY n),
  '[{"tool":"list_findings","rows":25,"read":25,"total":25},{"tool":"list_remediation_tasks","rows":12,"read":12,"total":12}]', 'openai_compatible', 'example-model', now() - interval '3 minutes'
FROM three;

-- CI pipelines and runs of the demo organization.
--
-- A CI run reaches the platform only with an OIDC token signed by the CI
-- provider, which a scratch stack cannot obtain. This writes what GitHub
-- Actions and GitLab CI pipelines would have produced over the last weeks:
-- most pass, two fail on the default branch, one stopped running and one has
-- a scanner that failed. (infra-terraform is added in 45-docs-extra.sql.)

DO $$
DECLARE
  t_id   uuid := (SELECT id FROM tenants WHERE slug = 'example-corp');
  tools  jsonb := '[{"name":"opengrep","version":"1.31.0"},{"name":"trivy","version":"0.77.0"},{"name":"betterleaks","version":"1.10.1"}]';
  repo   record;
  trust  uuid;
  iss    text;
  path   text;
  flow   text;
  url    text;
  p_id   uuid;
  r_id   uuid;
  i      int;
  is_pr  boolean;
  ok     boolean;
  broken int;
  at_    timestamptz;
  last_r uuid;
BEGIN
  IF t_id IS NULL THEN RAISE EXCEPTION 'organization example-corp not found'; END IF;
  DELETE FROM ci_pipelines WHERE tenant_id = t_id;

  FOR repo IN
    SELECT a.id AS asset_id, a.name AS full_name, x.*
    FROM assets a
    JOIN (VALUES
      ('github.com/example-corp/web-app',             '700100201', 14, interval '1 day',  interval '1 day',      false, 0),
      ('github.com/example-corp/payments-api',        '700100202',  9, interval '1 day',  interval '1 day',      false, 0),
      ('github.com/example-corp/mobile-api',          '700100204', 11, interval '1 day',  interval '5 hours',    false, 0),
      ('github.com/example-corp/identity-service',    '700100205',  8, interval '1 day',  interval '9 hours',    false, 0),
      ('github.com/example-corp/admin-portal',        '700100206', 10, interval '1 day',  interval '2 hours',    true,  0),
      ('github.com/example-corp/search-indexer',      '700100207',  7, interval '2 days', interval '2 days',     false, 1),
      ('github.com/example-corp/docs-site',           '700100208',  5, interval '1 day',  interval '23 days',    false, 0),
      ('gitlab.com/example-corp/notification-worker', '41200301',   8, interval '1 day',  interval '7 hours',    false, 0),
      ('gitlab.com/example-corp/billing-jobs',        '41200302',  12, interval '1 day',  interval '40 minutes', true,  0)
    ) AS x(name, repo_id, n_runs, every, last_age, failing, broken)
      ON a.name = x.name
    WHERE a.tenant_id = t_id
  LOOP
    p_id := gen_random_uuid();
    path := regexp_replace(repo.full_name, '^[^/]+/', '');
    IF repo.full_name LIKE 'gitlab.com/%' THEN
      iss := 'https://gitlab.com'; flow := '.gitlab-ci.yml';
    ELSE
      iss := 'https://token.actions.githubusercontent.com'; flow := '.github/workflows/openctem.yml';
    END IF;
    trust := (SELECT id FROM ci_trust_configs WHERE tenant_id = t_id AND issuer = iss ORDER BY created_at LIMIT 1);
    INSERT INTO ci_pipelines (id, tenant_id, provider, issuer, external_repo_id, workflow_path, repository_asset_id,
      trust_config_id, repository_name, workflow_name, default_branch, first_run_at, sensor_version, tools,
      median_interval_seconds, created_at, updated_at)
    VALUES (p_id, t_id, split_part(repo.full_name, '.', 1), iss, repo.repo_id, flow, repo.asset_id, trust,
      path, 'OpenCTEM code scan', 'main', now() - repo.last_age - (repo.n_runs - 1) * repo.every,
      'v0.7.1', tools, extract(epoch FROM repo.every)::int,
      now() - repo.last_age - (repo.n_runs - 1) * repo.every, now());

    FOR i IN 1..repo.n_runs LOOP
      r_id := gen_random_uuid();
      is_pr := (i % 3 = 0) AND i < repo.n_runs;
      ok := NOT (i = 4 OR (repo.failing AND i = repo.n_runs));
      broken := CASE WHEN i = repo.n_runs THEN repo.broken ELSE 0 END;
      at_ := now() - repo.last_age - (repo.n_runs - i) * repo.every;
      url := 'https://' || repo.full_name
        || CASE WHEN iss = 'https://gitlab.com' THEN '/-/pipelines/' ELSE '/actions/runs/' END
        || (9100000000 + i * 37);
      INSERT INTO ci_runs (id, tenant_id, trust_config_id, repository_asset_id, provider, issuer, repository, ref, branch,
        commit_sha, pull_request, default_branch, is_default_branch, event, actor, external_run_id, run_attempt, workflow,
        pipeline_url, status, verdict, verdict_detail, evaluated_at, reports_count, findings_count, created_at, updated_at,
        pipeline_id, sensor_version, tools, scan_failures)
      VALUES (r_id, t_id, trust, repo.asset_id, split_part(repo.full_name, '.', 1), iss, path,
        CASE WHEN is_pr THEN 'refs/pull/' || (100 + i) || '/merge' ELSE 'refs/heads/main' END,
        CASE WHEN is_pr THEN 'feature/change-' || i ELSE 'main' END,
        substr(md5(repo.full_name || i), 1, 40),
        CASE WHEN is_pr THEN (100 + i)::text ELSE '' END,
        'main', NOT is_pr,
        CASE WHEN NOT is_pr THEN 'push' WHEN iss = 'https://gitlab.com' THEN 'merge_request_event' ELSE 'pull_request' END,
        (ARRAY['sam-sample', 'casey-placeholder', 'jordan-sample'])[1 + i % 3],
        (9100000000 + i * 37)::text, '1', 'OpenCTEM code scan', url,
        'evaluated', CASE WHEN ok THEN 'pass' ELSE 'fail' END,
        CASE WHEN ok THEN '{"reasons":[]}'::jsonb ELSE '{"reasons":[{"rule":"fail_on_severity","severity":"high","count":2}]}'::jsonb END,
        at_ + interval '6 minutes',
        3, CASE WHEN ok THEN 4 + i % 3 ELSE 9 END,
        at_, at_ + interval '6 minutes',
        p_id, 'v0.7.1', tools, broken);
      last_r := r_id;
    END LOOP;

    UPDATE ci_pipelines SET
      last_run_at = now() - repo.last_age + interval '6 minutes', last_run_id = last_r, last_run_status = 'evaluated',
      runs_count = repo.n_runs,
      last_default_run_at = now() - repo.last_age,
      last_default_verdict = CASE WHEN repo.failing THEN 'fail' ELSE 'pass' END,
      last_default_verdict_at = now() - repo.last_age,
      last_pr_verdict = 'pass', last_pr_verdict_at = now() - repo.last_age - repo.every,
      last_scan_failures = repo.broken
    WHERE id = p_id;
  END LOOP;
END $$;

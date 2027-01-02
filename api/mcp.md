---
title: MCP server
parent: API
nav_order: 4
---

# MCP server

See how it works: [MCP server and OAuth](../how-it-works/identity/mcp-oauth.md).

OpenCTEM runs a **Model Context Protocol (MCP) server**, so an AI application can answer questions
about your organization's exposure in natural language: "which KEV findings are open on
internet-facing assets?", "why is this finding P0?", "draft the executive summary for this pentest
campaign". What a person can ask, in everyday words, is in
[What your AI app can do](../user-guide/what-your-ai-app-can-do.md).

It reuses the same tenant-scoped read services as the REST API. These tools change something:

- `add_finding_comment` adds comments, and can say what the application concluded;
- `report_fix` says that findings are fixed;
- `update_findings` confirms findings as real, starts work on them or assigns them;
- `propose_finding_status` asks for a false positive or an accepted risk;
- `withdraw_request` takes such a request back;
- `request_severity` changes the severity of a finding;
- `request_retest` asks for a re-check of findings;
- `mark_duplicate` folds findings into the one they repeat, and always asks the person first;
- `save_tasks` creates or changes remediation tasks;
- `undo_change` takes back changes this application made;
- `draft_pentest_finding` saves a draft that another campaign member confirms.

A change is made at once unless the person or the organization asked to be asked
([when a change waits](#when-a-change-waits)). Each follows the person's own rights and the organization's approval rules,
and runs only for a person's OAuth connection that was given its write scope; API keys cannot change
anything. By default the organization's policy lets members give write scopes; an administrator
unticks them on the **Policy** tab.

{: .important }
> A connection or key works only while its person is on the list
> [Who can use AI](../user-guide/12-connect-an-ai-assistant.md#before-the-first-connection-who-can-use-ai).
> The list starts empty. Until a person is on it, every call answers `403` with `AI_ACCESS_REQUIRED`.

## Endpoint

```
POST https://openctem.example.com/api/v1/mcp
Authorization: Bearer oct_...
Content-Type: application/json
```

- Each organization also has an address of its own, `/api/v1/mcp/o/<id>`, with its own sign-in and connection, so that one
  application can work with several organizations side by side. A token or key of one organization is refused at the
  address of another. Connections at the shared address above keep working.
- Transport: MCP over HTTP, one JSON-RPC 2.0 request and one JSON response per `POST` (no
  server-sent events). Protocol revisions `2024-11-05`, `2025-06-18` and
  `2025-11-25`. `initialize` answers the one the client asks for. A later request may name it in
  `MCP-Protocol-Version`; a revision the server does not speak is `400`.
- Methods: `initialize`, `ping`, `tools/list`, `tools/call`, `prompts/list`, `prompts/get`;
  `notifications/*` are acknowledged with `202` and no body.
- Authentication: either an OAuth access token, issued after a person signs in and approves the
  assistant (see [Connect an AI assistant](../user-guide/12-connect-an-ai-assistant.md)), or a
  tenant [API key](authentication.md#tenant-api-keys). A browser session, a JWT or an import-only key is refused. Any
  authentication failure is a plain `401` with a `WWW-Authenticate` header that points to the
  protected-resource metadata, so a client can start the sign-in. The organization's policy can
  turn either method off, or turn the whole MCP server off.
- A request from a browser page on a foreign origin is refused before authentication.

## Connect a client

Most people should connect with OAuth, which needs no key: add the endpoint URL to the assistant
and approve it in OpenCTEM. The steps, the consent screen and the organization policy are in
[Connect an AI assistant](../user-guide/12-connect-an-ai-assistant.md). The rest of this section
is the API-key method for scripts and clients without OAuth support.

![The Outside AI apps (MCP) settings page on the Connect tab: the status chips, the application to choose and the commands to copy]({{ site.baseurl }}/assets/images/api/mcp-connect.png)

1. In the console open **Settings > AI > Outside AI apps (MCP)**. On the **Connect** tab
   answer **In a job without a person** and choose **Make a key**.
2. Choose what the key is for:
   - **Read findings and assets**: scopes `findings:read`, `assets:read`,
     `compliance:frameworks:read`. It does not include `attack_surface:paths:read`, which
     `get_exposure_chains` needs.
   - **Write pentest reports**: scopes `pentest:campaigns:read`, `pentest:findings:read`,
     `pentest:retests:read`, `pentest:templates:read`.
3. Copy the key (shown once) and the configuration block the page shows, for example:

```json
{
  "mcpServers": {
    "openctem": {
      "type": "http",
      "url": "https://openctem.example.com/api/v1/mcp",
      "headers": { "Authorization": "Bearer oct_..." }
    }
  }
}
```

For Claude Code you can also add it from the command line:

```bash
claude mcp add --transport http openctem https://openctem.example.com/api/v1/mcp \
  --header "Authorization: Bearer $OPENCTEM_MCP_KEY"
```

Whether your installation needs an address reachable from the internet depends on the application: see
[Does it need a public address?](../user-guide/12-connect-an-ai-assistant.md#does-it-need-a-public-address).

An organization can turn API keys off on the MCP server (**Policy** tab); such a key is then refused.

The key of a [service account](authentication.md#service-accounts) works on the MCP server only
while the person who created the account is an active member and may use AI. When that person leaves,
somebody who may use AI makes a new service account and a new key. A key also stops when the person who
made it leaves, or may no longer manage service accounts.

Check the connection with a raw call:

```bash
curl -s https://openctem.example.com/api/v1/mcp \
  -H "Authorization: Bearer $OPENCTEM_MCP_KEY" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

`tools/list` returns only tools the key's scopes allow. It is a
[short list](#the-short-list-of-tools); `find_tools` brings the others.

## OAuth connection

OpenCTEM is the OAuth 2.1 authorization server of its own MCP endpoint, so a client needs only the
endpoint URL. The platform serves these paths on the API origin (a custom reverse proxy must route
them to the API):

| Path | Purpose |
|---|---|
| `GET /.well-known/oauth-protected-resource` and `/.well-known/oauth-protected-resource/api/v1/mcp` | Protected-resource metadata (RFC 9728) naming the authorization server |
| `GET /.well-known/oauth-authorization-server` | Authorization-server metadata |
| `GET /oauth/authorize` | Starts the authorization-code flow with PKCE `S256` and the `resource` indicator; sends the person to the consent page |
| `POST /oauth/device_authorization` | Starts a terminal sign-in with a code (OAuth device authorization grant, RFC 8628): answers a `device_code`, a `user_code` (`XXXX-XXXX`), `verification_uri` `<APP_URL>/oauth/device`, `expires_in` 600 and `interval` 5. There is no `verification_uri_complete`: the person always types the code. Limited per address like the token endpoint |
| `POST /oauth/token` | Exchanges the code, and refreshes tokens. With `grant_type=urn:ietf:params:oauth:grant-type:device_code` it polls a terminal sign-in: `authorization_pending`, `slow_down` (the interval grows by 5 seconds, up to 60), `access_denied`, `expired_token`, then the usual token response |
| `POST /oauth/revoke` | Revokes a token |
| `POST /oauth/register` | Dynamic client registration (RFC 7591); answers only when the operator set `MCP_OAUTH_DCR_ENABLED=true`. Such clients are always shown as unverified |

- **Client identity.** A client identifies by a client ID metadata document (an `https` URL it
  publishes, fetched without redirects, public addresses only; the server uses a copy when it
  cannot read that page: the one it last read, at most 90 days old, or the one in the release for Claude
  Code, Claude and Visual Studio Code) or by a client ID an administrator
  registered for the organization. Every client is a public client: PKCE, never a secret. A
  metadata-document client is stored only when a signed-in person approves the consent (the fetched
  document travels with the authorization request until then), so unauthenticated requests cannot
  add applications; a client blocked after the request started is refused at approval. Approving a
  consent is a [sensitive action](authentication.md#step-up-for-sensitive-actions).
- **Terminal sign-in with a code.** Only the platform's terminal client `octc_terminal` and
  clients an administrator registered for the organization may use the device grant (an
  organization client works in its own organization only); metadata-document and dynamic clients get
  `unauthorized_client`. The person enters the code at `/oauth/device` in a signed-in browser
  (`POST /api/v1/oauth/device`, limited per address and per person); the first person who enters a
  code owns the request, and every unusable code gets the same `404`. The consent page shows the
  address and user agent the terminal asked from next to the person's own address; the connection
  reads what the person may read, and the connection is listed with
  `flow: device` (**Terminal sign-in**). A device code works only for its client, once; a replayed
  one revokes the connection it created. The organization policy field `device_flow_allowed` (on by
  default) refuses new codes and stops existing terminal connections when off. Both the device
  endpoint and the grant type are advertised in the authorization-server metadata.
- **Tokens.** Authorization codes last 60 seconds. Access tokens (`octm_at_...`) last 10 minutes and
  are bound to one person, one organization, one application and the MCP endpoint. Refresh tokens
  (`octm_rt_...`) rotate on every use; presenting a used one again revokes the connection. An unused
  refresh token lasts 14 days, and a connection ends at the policy's **Connections last (days)**
  limit (1 to 90, default 90).
- **Requests.** Each connection may send 3,600 requests an hour. All applications that
  one person connected also share 3,600 requests an hour, over every organization. Over the limit
  the answer is `429` with `Retry-After`.
- **Scopes.** Read: `mcp:findings.read`, `mcp:assets.read`, `mcp:compliance.read`,
  `mcp:pentest.read`, `mcp:tasks.read` (`findings:remediation:read`),
  `mcp:scope.read` (permission `attack_surface:scope:read`, for `check_scope`)
  and `mcp:paths.read` (permission `attack_surface:paths:read`, for `get_exposure_chains`),
  offered up front and shown on the consent page. Write: `mcp:findings.comment`
  (`findings:comment`), `mcp:findings.propose` (`findings:write`) and `mcp:pentest.draft`
  (`pentest:findings:write`), never offered up front: granted only through an `insufficient_scope`
  challenge and only when the organization's policy allows them (allowed by default; an
  organization that saved a narrower list keeps it). Wider scopes can be asked for:
  `mcp:read` (everything the person may read, without administration and secrets), `mcp:work`
  (comments, reported fixes and requests), `mcp:findings.work` (what `mcp:work` covers, and the changes to
  findings and remediation tasks the person may make) and `mcp:write` (the changes the person may make, without
  administration, approvals and secrets). A wider scope covers the narrower ones. The person
  [chooses how much](../user-guide/12-connect-an-ai-assistant.md#how-much-it-may-do) of what was asked for the
  connection gets, so read the granted scopes in the token response. `mcp:read` beside single read scopes is a choice the person
  can take away on the consent page. `mcp:work.take` is there when the person agreed to
  [give the agent work](#the-short-list-of-tools); it opens no tool in this version. When the policy lists a wide scope, it
  also allows the narrower ones inside it. On every request a
  token can do at most what its scopes allow and the person still holds; suspending, blocking or
  removing the person, or the membership passing its end date, ends it at once. A password reset, a
  password change and "sign out all others" revoke the person's connections in every organization
  (the next refresh answers `invalid_grant`).
- **Two-factor.** A connection also follows the organization's two-factor
  rule. A member the rule covers who has no second factor cannot connect or renew, and
  turning the rule on ends the connections of such members. A connection made before
  the last change of the person's password or two-factor ends at its next request.
  A connection ended this way answers `401` at the MCP endpoint and `invalid_grant` at
  the token endpoint. API keys keep working.
- **Errors for application developers**. After a `server_error` from the
  token endpoint the same authorization code can be used again until it expires. When
  an authorization request has an error, an application that is neither registered by
  an organization nor published on a host the platform trusts gets no error at its
  redirect address: the person sees an error page. Once the person has seen the
  request, the answer goes back as before, `access_denied` included.
- **A document on a private address.** An application's document is
  fetched from public addresses only, also where the installation allows private ranges
  for its own integrations. Existing connections keep working and renewing. To connect
  anew, an owner or administrator registers the application and gives it its client id.
- **Data scope.** A connection made with OAuth, in the browser or with a device code, reads what its person may
  read at every request ([What a connection reads](../user-guide/12-connect-an-ai-assistant.md#what-a-connection-reads)).
  Approving a device code for a person who reads all organization data always needs a fresh sign-in confirmation. A
  connection made earlier reads only the person's own data until its person widens it
  (`POST /api/v1/mcp-access/my-connections/{id}/person-reach`, with a sign-in confirmation; audit `mcp_grant.reach_widened`).
  `POST /api/v1/mcp-access/my-connections/{id}/scoped` and `.../connections/{id}/scoped` narrow one. A connection that had
  the former all-organization-data option keeps its shorter lifetimes. `oct_` keys read the data of the person's groups and
  scope rules. When a scope covers no assets, the empty results of the asset, finding, finding statistics and active CVE
  tools carry a `scope_notice`.
- **DPoP.** A client that supports DPoP (RFC 9449) gets tokens bound to its own key: every refresh
  and every MCP request carries a single-use proof (ES256 or EdDSA, at most 60 seconds old). An
  organization can require DPoP in its policy; bearer-only connections then stop working.
- **Policy.** The organization policy (MCP on or off, approved publishers, whether unverified
  applications are allowed, the scopes members may grant, API keys on the MCP server, DPoP, how long
  connections last, the TLP limit) is checked at consent, at every token issue and refresh, and on
  every request, so a change applies to existing connections at once. The platform operator can add
  hosts that every organization treats as verified with `MCP_OAUTH_TRUSTED_CLIENT_HOSTS`.
- **Names.** An application whose name starts with the product's name cannot ask for
  access, unless your organization registered it or the operator trusts its publisher. Existing
  connections keep working.

The person-facing steps and the administrator screens are in
[Connect an AI assistant](../user-guide/12-connect-an-ai-assistant.md).

## Tools

Every tool is confined to the connection's organization; none takes an organization argument.
Every tool carries MCP annotations: the read tools are marked `readOnlyHint: true`, so assistants that
auto-approve read-only tools do not ask on every read. The tools that change something are not
read-only. Each is
offered only to an OAuth connection that holds its write scope. No tool deletes. `change_with` still
carries `destructiveHint: true`, because it can stand for any tool.

`get_exposure_chains` needs the attack surface module, `compliance_posture` the compliance module,
the pentest tools the pentest module, the task tools the remediation module, the threat and indicator
tools the threat intelligence and indicators modules, `list_leaked_accounts` the leaked credentials
module, and `search_knowledge`, `get_ai_answer`, `list_ai_questions` and `describe_agent` the AI triage
module. When a module is off, its tools are not offered.

### The short list of tools

`tools/list` holds at most 19 tools, those of a normal day: `list_findings`, `get_finding`,
`finding_stats`, `get_vulnerability`, `search_assets`, `get_asset`, `my_work`, `list_tasks`, `get_status`,
`add_finding_comment`, `propose_finding_status`, `report_fix`, `update_findings`, `get_guide`, `about_connection`,
`describe_agent`, `find_tools`, `read_with` and `change_with`. A connection sees those of them it may
use. Every other tool below works as before, also when it is called by its name.

| Tool | Arguments | What it does | Needs |
|---|---|---|---|
| `find_tools` | `job`: what the user wants, in English or Vietnamese | up to five tools that fit, best first, with their arguments and how to run them. Only tools this connection can run now | none |
| `read_with` | `tool`, `arguments` | runs a tool that reads; the answer is that tool's own | the rights of that tool |
| `change_with` | `tool`, `arguments` | runs a tool that changes something, with that tool's rights, confirmation and audit entry | the rights of that tool |
| `describe_agent` | `skills` (each with `kind`: `check` or `fix_steps`), `version` | an AI agent says which kinds of work it can do. It gets nothing by that: this version has no tool with which it takes work | an OAuth connection |

### Read and change

| Tool | Arguments | Returns | Needs |
|---|---|---|---|
| `list_findings` | the Findings page's filters: `filter` (the list's search box syntax, for example `severity>=high kev=true`), `practice`, `exclude_practice`, `compliance_result`, `severity`, `status`, `state` (`open`, `fixed`, `dispositioned`, `closed`), `source`, `search`, `asset_id`, `asset_type` (comma list of asset types), `asset_domain` (comma list; `example.com` is the domain and every asset under it, `*.example.com` only under it), `asset_name` (a pattern, `*` and `?`), `cve`, `kev`, `min_epss`, `priority_class` (`P0` to `P3`), `sla_status`, `assignee` (`me` or a user id), `created_after`, `created_before`, `updated_after`, `updated_before`, `sort` (a field, `-` for descending); `view` (a saved view), `turn` (who it waits for: `check`, `fix`, `approver`, `platform`), `reviewer` (`me` or `nobody`) and `out_of_scope` (`exclude` by default, `only`, `include`); `page`, `limit` (default 25, max 100) | findings in the Findings page's order, each with its priority class, KEV, EPSS, SLA status and first detection; comma lists match any value, filters combine | `findings:read` |
| `get_finding` | `finding_id`; `include` (any of `priority`, `moves`, `requests`, `retests`, `ticket`, `task`; also `description`, `location`, `evidence`, `comments`, `history`, see [details](#details-of-a-finding)) | one finding; with its deadline and a link to its page, and the parts named in `include`. `target` is the web address, or the host with its port, that the finding is about, and `target_protocol` its protocol (`unknown` when the scanner named none); both are left out for a finding in code and for an address too long to send whole | `findings:read`; `task` also needs `findings:remediation:read` |
| `get_guide` | `name`, `file` | the built-in guides ([skills](../user-guide/12-connect-an-ai-assistant.md#skills)), or one whole guide | none |
| `about_connection` | none | which organization and person the connection works for, how it signed in, and the server version. Also `data_scope` (`all_organization` or `own_groups`) and `visible_assets`, how many assets it sees | none |
| `list_saved_views` | none | your saved views of the Findings page, for `view` of `list_findings` | `findings:read` |
| `finding_stats` | none | open findings: `open`, `open_by_severity`, `kev_open`, `epss_high_open`, `sla_breached`. Findings in every state: `total`, `by_status`, `by_severity_all_states`. `kev_open` counts the same findings as the `open_kev_findings` of `list_active_cves` | `findings:read` |
| `list_active_cves` | `kev_only`, `min_epss` (0 to 1), `severity`, `page`, `limit` | the CVEs of open findings you can see, one row per CVE, riskiest first (priority, KEV, emerging threat, EPSS, CVSS, assets), read through the vulnerabilities list; each row has `open_kev_findings` and `catalog_status` (`in catalog`, or `not in catalog` when title, CVSS and EPSS come from the findings) | `findings:read` |
| `get_vulnerability` | `cve` (a CVE or an advisory id such as `GHSA-...`), `asset_search`, `page`, `limit` (max 25) | whether you are affected, what is known about it, the components and versions found, what to upgrade to, and the affected assets you can see. The verdict `no_evidence` is no proof of being safe | `findings:read` and `findings:vulnerabilities:read` |
| `list_vulnerabilities` | `severity`, `state` (`open` by default), `kev`, `exploit`, `has_fix`, `emerging`, `past_sla`, `min_epss`, `search`, `sort`, `page`, `limit` | the Vulnerabilities page, one row per CVE on findings you can see | `findings:read` and `findings:vulnerabilities:read` |
| `list_threats` | `view` (`affected`, `unsure`, `closed`), `state`, `level`, `tier`, `internet_facing`, `kev`, `search`, `page`, `limit` | the Emerging threats page, highest score first | `findings:vulnerabilities:read` |
| `get_threat` | `threat_id` | one emerging threat, why it has its score, what is recommended, and the affected assets you can see | `findings:vulnerabilities:read` |
| `list_indicators` | `matches`, `indicator_id`, `page`, `limit` (max 25) | the indicators of compromise you keep, or where they were seen | `threat_intel:read` |
| `list_threat_actors` | `type`, `search`, `page`, `limit` | the threat groups you keep, with techniques and references | `threat_intel:read` |
| `list_leaked_accounts` | `state`, `search`, `page`, `limit` | accounts of the organization found in leaks. Never a password, its type or where it leaked | `findings:credentials:read` |
| `search_knowledge` | `query` (a few words, at most 200 characters) | the best passages of your organization's own knowledge | `ai:knowledge:read` |
| `get_program_figures` | `sections` (any of `summary`, `mttr`, `velocity`, `trend`, `process`, `program`, `data_quality`), `days` (1 to 365, default 30) | the figures of the insight pages. A section that is kept for the whole organization only says so to a person who sees a part of it | `dashboard:read` |
| `get_ai_answer` | `finding_id` | what the organization's own AI said about a finding. An opinion, not a decision; its reasons come only with [details](#details-of-a-finding) | `findings:read` |
| `list_ai_questions` | `group` (`needs_look`, `working`, `finished`), `page`, `limit` (max 25) | the questions about findings you asked that AI | `findings:read` |
| `list_tasks` | `assignee` (`me` by default, with your groups, or `all`), `state`, `overdue`, `search`, `page`, `limit` | remediation tasks, soonest deadline first; `hidden_findings` counts what you may not see | `findings:remediation:read` |
| `get_task` | `task_id`, `page`, `limit` | one task with its tickets and findings | `findings:remediation:read` |
| `get_status` | `kind` (`request`, `confirmation` or `retest`), `id`; for `retest` up to 50 re-checks | what became of a request, of a change that waits for the person, or of re-checks: still running, fixed, still there, or not checked and why | `findings:read` |
| `explain_finding_priority` | `finding_id` | why a finding has its priority (KEV, EPSS, reachability, severity weighting) | `findings:read` |
| `list_finding_transitions` | `finding_id` | the status moves of a finding the caller may make, each with how (direct, approval request, duplicate picker), the inputs it needs, or the reason codes why not: `missing_permission` (the person lacks the right), also `connection_lacks_right`, `organization_limits_ai` and `only_on_the_page` (with `console_url`, the page where the person does it). The moves are in `untrusted_data.transitions` | `findings:read` |
| `get_exposure_chains` | none | shortest attack paths from public entry points to KEV or crown-jewel assets; a chain of length 0 is an asset exposed directly, `summary.multi_hop_chains` counts the others, and `relationship_note` says when no asset relationships exist to build longer paths; steps outside the key owner's data scope come back as hidden steps without name or type | `attack_surface:paths:read` |
| `list_remediation_groups` | `page`, `limit` | remediation groups (findings fixed by the same solution), most findings first | `findings:read` |
| `list_assets` | `exposure` (`public`, `private`, `unknown`), `criticality`, `search`, `page`, `limit` | assets, riskiest first, with `risk_score` (0 to 100) and `risk_scored_at` | `assets:read` |
| `search_assets` | `filter` (the inventory's search box syntax, for every other field), `query` (name or description text, an IP address or a CIDR), `cve` (assets with an open finding of it), comma lists `type`, `exposure`, `criticality`, `monitoring_state`, `scope_status`, `technology`; `internet_facing`, `has_findings`, `owner_id` (a user or group); `page`, `limit` (default 25, max 100) | the assets you can see, as the console's inventory filters them, riskiest first, each with a link to its asset page | `assets:read`; the `cve` filter also needs `findings:read` |
| `get_asset` | `asset_id`, or `name` (exact); `sections` (any of `overview`, `findings`, `coverage`, `ports`, `lineage`, `changes`, `owners` and `technologies`; default all) | one asset as its page shows it: identity and attributes, open findings by severity and the top ones by priority, coverage per capability (last run, gaps and their causes), open ports and services of the addresses it resolves to, how it was discovered, and recent changes. Each section is the asset page's own data under the same data scope; a section you may not read says so | `assets:read`; the `findings` section also needs `findings:read` |
| `compliance_posture` | none | framework and control totals, overdue controls | `compliance:frameworks:read` |
| `list_campaigns` | `phase` and `role` (arrays), `search`, `include_archived`, `page`, `limit` (max 50) | your pentest campaigns with your role, the phase, TLP, dates, finding counts and the next action for your role | `pentest:campaigns:read` |
| `my_work` | `page`, `limit`; `since` (the `cursor` of the last answer) and `changes_after` | your active campaigns that need something from you: your drafts, findings assigned to you, reviews, retests (for a client: published findings still open). Also what waits for you outside campaigns: the Inbox counts, findings by deadline, your requests and what was decided, requests you may decide, and your remediation tasks; `not_included` names what the connection may not read, and which of it the person may read in the console | `pentest:campaigns:read`; this or `findings:read` |
| `get_campaign` | `campaign_id` | a pentest campaign's report context; the emergency contact and escalation details only for the campaign lead | `pentest:campaigns:read` |
| `list_campaign_findings` | `campaign_id`, `severity` and `status` (arrays), `search`, `page`, `limit` (max 50) | a campaign's findings with report fields, filtered before paging (`total`, `has_more`, `next_page`) | `pentest:findings:read` |
| `get_pentest_finding` | `finding_id` | one pentest finding with full report fields (evidence as counts only) | `pentest:findings:read` |
| `list_retests` | `campaign_id`, `page`, `limit` | retests of a campaign, newest first | `pentest:retests:read` |
| `list_finding_templates` | `category`, `search`, `limit` | reusable finding templates | `pentest:templates:read` |
| `campaign_report_stats` | `campaign_id` | working counts by severity and status (drafts included), CVSS, progress | `pentest:campaigns:read` |
| `check_scope` | `target` (domain, IP, CIDR or URL, at most 512 characters), `intensity` (`passive`, `active` default, `intrusive`), `program_id` | whether the target may be tested at that intensity: `allowed`, `passive_only` or `refused`, with reason codes and a hint (see below); not available while the scope module is off | `attack_surface:scope:read` |
| `add_finding_comment` | `finding_id`, `content` (Markdown without HTML, at most 4000 characters), or `comments` (up to 50, one for each finding); `result` with `known_by` ([what the application concluded](#adding-a-comment)); `visibility` (`team` or `client`, pentest findings only), `confirmation_id` | internal comments ([when it asks](#adding-a-comment)) | `findings:comment` |
| `report_fix` | `finding_ids` (1 to 200), `note` (what was changed, at most 2000 characters), `commit`, `confirmation_id` | says that findings in progress are fixed ([when it asks](#when-a-change-waits)). They stay open as `fix_applied` until the fix is checked. Findings that do not fit stay as they are and come back in `left_out` with the reason. For findings assigned to the person or their group, or on an asset they own | `findings:fix_apply` |
| `update_findings` | `changes` (1 to 200), each with `finding_id` and a `status` (`confirmed` or `in_progress`), an `assignee` (`me`, `none` or `asset_owner`) or both, and a `reason` (at most 1000 characters); `confirmation_id` | confirms findings as real, starts work on them or assigns them ([more](#changing-a-status)) | `findings:status`; `findings:fix_apply` to start work on a finding of one's own; `findings:assign` to assign. The connection needs `mcp:findings.work` or `mcp:write` |
| `withdraw_request` | `approval_id`, `confirmation_id` | takes back a pending request of the person; at once unless the person is asked ([when](#when-a-change-waits)) | `findings:write` or `findings:request` |
| `propose_finding_status` | `finding_id`, `status` (`false_positive` or `accepted`), `closure_reason`, `justification` (at most 2000 characters), all required; `expires_at` (accepted only). `closure_reason` for `false_positive`: `component_not_present`, `vulnerable_code_not_present`, `vulnerable_code_not_in_execute_path`, `vulnerable_code_cannot_be_controlled_by_adversary`, `inline_mitigations_already_exist`, `detection_error`, `test_or_example_code`. For `accepted`: `risk_accepted`, `compensating_control`, `wont_fix`, `no_fix_available` | an approval request in the person's name, decided by another person (see below) | `findings:write`; also `findings:request`, which the Remediator and Remediation lead roles hold |
| `request_severity` (found with `find_tools`) | `finding_id`, `severity` (or `restore`), `reason`, `confirmation_id` | changes the severity of one finding. A raise applies; lowering waits for a second person unless the person may decide it alone | `findings:severity` |
| `request_retest` (found with `find_tools`) | `finding_ids` (1 to 50), `confirmation_id` | asks for a re-check, as **Retest** does. A clean check can close a finding as fixed. Ask for the result with `get_status` | `findings:verify` |
| `mark_duplicate` (found with `find_tools`) | `pairs` (1 to 50) of `finding_id` and `duplicate_of`, `confirmation_id` | folds findings into the one each repeats. It cannot be undone, so the person always confirms the list once. The finding that stays may not be less severe | `findings:triage` |
| `save_tasks` (found with `find_tools`) | `tasks` (1 to 20), `preview`, `request_id`, `confirmation_id` | creates or changes remediation tasks. Findings already in a task or with an issue of their own are left out and named | `findings:remediation:write` and `findings:read` |
| `undo_change` | `change_ids` (1 to 200), `confirmation_id` | takes back changes this application made at once in the last 30 days. A finding somebody changed since stays as it is | the right the change itself needs |
| `draft_pentest_finding` | `campaign_id`, `title`, `severity`, `description` (required); `asset_id` or `affected_targets`, `steps_to_reproduce`, `request_responses` (at most 10), `cvss_vector`, `cwe_id`, `owasp_category`, impacts, `remediation_guidance`, `reference_urls` | a draft pentest finding (see below) | `pentest:findings:write` and the `pentest` module |

A tool or prompt that gets an argument it does not list, `tenant_id`
included, refuses the call with `invalid_argument`. The text names the argument and
lists the ones it takes. Spell names as `tools/list` does.

`list_findings`, `list_active_cves`, `list_assets`, `list_remediation_groups`, `search_assets` and the
pentest list tools are paged: pass `page` (from 1) and `limit`, and read `total`, `has_more` and
`next_page` in the result. A refused `sort` answers with the fields that can be sorted by. A finding's status is per finding and per asset: the same CVE can be a false
positive on one asset and new on another.

`list_findings` of a connected application starts with the filters of the Findings page (open findings, no
compliance checks, informational ones as the organization chose) and says in `left_out` how many findings they hide. Send
`state=all`, `severity=info` or `practice=compliance` to read them. API keys and calls with `updated_after` work as before.

When a connection reads only the assets of the person's groups, the asset and finding tools add `scope_notice`, for example "You can see 12 of 40
assets; the rest are not assigned to a group you belong to." The organization's total is shown only to a
person whose role reads it in the web console.

`get_asset` and `search_assets` return console links only when the operator set `APP_URL`.

### When a change waits

A change of a connected application is made at once. It waits for the person when the organization chose
**Ask before every change** or set that kind of work to ask, or when the person asked to
[be asked first](../user-guide/what-your-ai-app-can-do.md#when-it-asks-you-first). This also covers connections made
before the upgrade.

The call then returns a link to `/mcp/confirm/<id>` in OpenCTEM and says why it asks. The person who connected the
application checks the exact change there and chooses **Confirm**, which carries it out, or **Refuse**. The application
reads the result with `get_status`. Asking again for a change that already waits gives the same link.

A confirmation is bound to the connection, the tool and the arguments and is used once. It waits 15 minutes
for the person's answer.

### Adding a comment

The comment is internal and never sent to integrations. On a pentest finding it is visible to the campaign team only,
unless `visibility` is `client`, which only the campaign lead or a reviewer may set. Such a comment is saved
at once only when the application names that audience; otherwise it is refused. Text with hidden characters is refused.
The confirmation page shows the whole text and, as a field of its own, who can read it; a change that cannot
be shown in full is refused. Requests, confirmations and refusals are audit-logged (`mcp_action.requested`,
`mcp_action.confirmed`, `mcp_action.refused`).

With `result` the application says what it concluded: `real`, `false_positive`, a duplicate, not enough data, a person has
to decide, the fix holds or the fix fails. `known_by` says how it knows; real, false positive and the two about a fix need
it. The status of the finding never follows from it. People filter the findings list by **Checked by AI**.

The same comment sent twice within ten minutes is stored once.

### Limits

Three limits hold for each application and person; an administrator sets them
([Change limits](../user-guide/12-connect-an-ai-assistant.md#when-ai-has-to-ask)):

| Limit | Default |
|---|---|
| Work on findings in an hour | none |
| Fix reports and re-checks in an hour | 1,000 |
| All changes in a day | 50,000 |

They count findings, not calls. A change the person confirms on the page does not count. A refused call says how many are
left and when all of it fits; `about_connection` says what is left. Where changes ask first, at most 10 confirmations of
one application wait at a time and at most 20 may stay unanswered or refused in an hour.

### Changing a status

`update_findings` sets findings to `confirmed` or `in_progress`, as the status button of the console does, and assigns
them. `asset_owner` gives a finding to the person or team that owns its asset; with no owner or more than one, nobody is
chosen and the answer says so. It never closes, dismisses or reopens a finding. When the change [waits](#when-a-change-waits), the page lists the findings with a tick box
each, and shows for each its status before and after, the reason, what follows (linked tickets, automations) and whether it can be undone.

The change is refused, and nobody is asked, when it cannot be made: the finding already has the status, is closed, the
move does not exist from its status, or the organization asks for a longer reason. The answer then says why. Read
`list_finding_transitions` first to see the moves.

### Asking for a false positive

An application that asks for `false_positive` without having read the finding's evidence on that connection gets
`evidence_first`, with the call to make next. Where the organization lets one person decide, a false positive or accepted
risk asked for through a connection with **Work on findings for you** or **Make changes you may make yourself** is applied at
once in the person's name. Where a second person is required, it stays a request.

### Details of a finding

Without them `get_finding` sends the title, severity and state. The parts `description`,
`location`, `evidence`, `comments` and `history` come only when the organization allows it, the
application is verified or, signed in with a terminal code, and its person agreed after it was
allowed. API keys never get them. `details_available` says whether they can come, and `left_out` names
each part that did not, with the reason: `off`, `unverified_application`, `not_consented`, `api_key` or
`cut`. Secrets, login data, e-mail addresses, telephone numbers and names of people are taken out, and
pentest, red team, bug bounty, incident and threat intelligence findings give nothing. More in
[Details and evidence of findings](../user-guide/what-your-ai-app-can-do.md#details-and-evidence-of-findings).

Without details, web addresses come without their query values, with `target_incomplete`, and an
application cannot search, filter or sort findings by a text it is not sent; such a call is refused.

### Checking scope

`check_scope` gives the same answer a scan would get from the organization's scope entries. It never
widens a scope and never lists scope entries or deny-list contents. A lookup error refuses. A target
covered only by a bug-bounty program rule is allowed only for a member of that program who names it
in `program_id`. A refusal says it is the platform's decision and that variations of it are refused
too. Each connection may ask 30 times a minute (burst 10; a limited call answers with
`retry_after_seconds`), and the audit trail stores the target as a digest.
A target that only a private program covers answers `no_entry` to a person outside that
program. Members of the program and organization owners get the full answer.

### Proposals and pentest drafts

- `propose_finding_status` changes nothing on the finding: it files an approval request in the
  person's name, marked as written by the AI application, and another person decides it in the
  approval queue (`/findings/approvals`); the person cannot approve it. Use
  `list_finding_transitions` first: only findings that offer this move as an approval request accept
  it. One pending request per finding; pentest findings are reviewed in their campaign instead.
- `draft_pentest_finding` saves the finding in the name of the person who connected the
  application, always as a draft that the campaign client never sees, after the campaign membership,
  TLP limit and AI switch checks and under the usual phase and role rule for adding findings. The
  finding records the application (`drafted_via`), kept on every edit, and the finding sheet shows
  **Proposed by AI application**. The person cannot confirm a draft their application wrote: another
  campaign member (a reviewer or the lead) does. A finding with the same title in the campaign
  answers a conflict. Recorded request/responses are masked and their secrets encrypted like any
  pentest evidence.

### Pentest campaigns

- Pentest tools act for the key's user, with no administrator bypass: an administrator who is not a
  member of a campaign sees nothing of it. Start with `list_campaigns` or `my_work` to find a
  campaign instead of pasting ids.
- A campaign **client** sees their campaigns with published counts only and reads only the findings published
  to them with `get_pentest_finding` (any other finding answers `not_found`); the campaign-wide tools and prompts answer `not_found` to
  them.
- **TLP limit.** An organization administrator sets the highest TLP sent to AI applications in
  **Settings > AI > Outside AI apps (MCP) > Policy** (default TLP:AMBER). A campaign above it
  is refused by every pentest tool and prompt with the error `campaign_restricted`, and left out of
  `list_campaigns`, `my_work` and `list_findings` (the lists say how many they left out, with no
  names). A campaign lead can also tick **Keep this campaign away from AI assistants** on the
  campaign's Engagement card. Both changes are written to the audit log.

### Untrusted text and the result guard

Finding titles, descriptions, notes and scanner output can contain text written to manipulate an
AI assistant. Tool results return such text under `untrusted_data`, next to a `notice` telling the
model to treat it as data; prompts carry it in a separate, marked DATA message.

Before an assistant reads a tool result or a prompt data message, the server also cleans it:
bidirectional, zero-width and Unicode tag characters (invisible text that can carry instructions)
are removed, secrets (cloud keys, tokens, private keys, `password=` values) are redacted, and each
field is capped by kind (titles 240, descriptions 16000, short fields 1024 characters). A result
over 256 KB is not returned: the tool answers `result_too_large`, and the assistant should ask for
fewer items (a smaller `limit` or a narrower filter).

The value of a field named as a secret, such as `password`, `db_password` or `api_key`,
is masked whatever it looks like, and the text of a refused call is cleaned like a result. The
endpoint reads at most 1 MB per call and answers `413` to a larger one.

## Prompts

Prompts are report-section templates, pre-filled with campaign context, that the assistant uses to
draft text. `exec_summary` and `attack_narrative` use the same findings as the delivered report:
published findings only, no drafts, findings under review, false positives or duplicates, so the
numbers in the draft match the report.

, `exec_summary` and `attack_narrative` need `pentest:findings:read` as well as
`pentest:campaigns:read`, and `finding_writeup` adds a matching template only with
`pentest:templates:read`.

| Prompt | Arguments |
|---|---|
| `exec_summary` | `campaign_id` |
| `finding_writeup` | `finding_id`, `section` (`description`, `impact`, `remediation` or `all`) |
| `remediation_guidance` | `finding_id` |
| `attack_narrative` | `campaign_id` |

## Security model

- **Tenant isolation.** The organization comes only from the key. Tools have no tenant argument,
  so a prompt injection cannot widen the scope.
- **Least privilege.** Each tool checks its permission against the key's scopes (narrowed to what
  the key's user still holds). Keys are never administrators, so group-based data scope and
  pentest campaign membership apply.
- **Network policy.** The organization's IP allowlist applies (`403 IP_NOT_ALLOWED` outside it).
- **Rate limits.** A per-address limit runs before authentication, and the key's own hourly
  limit is shared with the REST API. A key or an MCP connection can also make at most 60 requests
  at once (burst 60); the hourly rate is unchanged, and a client that bursts above 60 gets `429`
  and should pace its requests. List tools return at most 100 rows (pentest lists 50 per page).
- **Platform decisions.** A refusal by a permission, a campaign role, a restricted campaign or a
  missing person-approved connection says that the platform made a policy decision, that variations
  of the call are refused too, and where a person can change it, so automated clients do not retry
  with other arguments.
- **Errors.** A tool failure is returned as a tool result with `isError: true` and
  `{"error": {"code", "message", "retryable"}}`. Codes: `invalid_argument` (the message names the
  argument), `not_found` (the item does not exist or you cannot read it: one answer for both),
  `forbidden`, `permission_denied` (the message says what is missing: the person's right, the connection's
  access, or the organization's permission for AI applications; for an API key it is the key's scope), `module_disabled`,
  `campaign_restricted` (TLP limit or the lead's switch), `ai_act_off` (the organization
  does not let AI do this) and `rate_limited` (too many changes), `not_confirmed` (a confirmation is
  missing, refused, expired, used or for other arguments), `conflict` (the item changed, already has a
  pending request or has a duplicate title; read it again), `result_too_large`, `unavailable` and
  `internal_error` (retry later; no internal detail is returned).
- **Audit.** Every `tools/call` is audit-logged with the tool name, the key or the connected
  application, the outcome and a
  sanitized summary of the arguments (identifiers and enum filters, never free-text search terms
  or result data).
  This includes calls that fail inside the server and, a limited number per connection,
  calls of a tool or prompt that does not exist.

Data an MCP tool returns is sent to the AI client you connected, and from there to its model
provider. Decide which scopes to grant with that in mind.

## Managing AI access (API)

The console's **Settings > AI > Outside AI apps (MCP)** page (tabs **Connect**, **Applications**,
**Connections**, **Policy**) uses these endpoints. They need a signed-in session; API keys and MCP
tokens are refused. Changing the policy, the registered applications or an access request is a
[sensitive action](authentication.md#step-up-for-sensitive-actions).

![The Policy tab of Outside AI apps (MCP) from Change on: the changes an application may make as the person, then how long a connection lasts and the highest TLP sent]({{ site.baseurl }}/assets/images/api/mcp-policy.png)

![The Applications tab of Outside AI apps (MCP): an access request from a member waiting for a decision, and the approved publishers]({{ site.baseurl }}/assets/images/api/mcp-applications.png)

| Endpoint | Who | Purpose |
|---|---|---|
| `GET`, `PUT /api/v1/mcp-access/settings` | `settings:read`; `settings:write` | The organization policy: on or off, approved publishers (at most 50), unverified applications, allowed scopes, API keys on MCP, DPoP, connection days, TLP limit |
| `POST`, `DELETE /api/v1/mcp-access/settings/finding-details` | owner or administrator with `settings:write` | Allow or stop details of findings. Allowing it always needs a fresh second factor |
| `GET`, `PUT /api/v1/mcp-access/acts` | owner or administrator, `settings:read`; `settings:write` | When AI has to ask |
| `GET /api/v1/mcp-access/status` | any member | Whether MCP, API keys and terminal sign-in are on. Also `address` (the installation's public address), `address_internal`, `sign_in` (`on` or `no_https_address`), `private_ca` (the certificate to trust, when the installation has its own) and `to_reconnect` (your applications to connect again) |
| `GET /api/v1/mcp-access/my-reach` | any member | How many assets an application you connect would see |
| `GET`, `POST /api/v1/mcp-access/clients`, `DELETE .../{id}` | `settings:read`; `settings:write` | Applications registered by the organization; deleting one ends its connections |
| `GET /api/v1/mcp-access/requests`, `POST .../{id}/approve`, `POST .../{id}/deny` | `settings:read`; `settings:write` | Members' access requests; approving adds the publisher host to the approved publishers |
| `GET /api/v1/mcp-access/my-connections`, `DELETE .../{id}` | any member | Your own connected applications |
| `POST /api/v1/mcp-access/my-connections/{id}/person-reach` | the connection's person | Let an older connection read what its person reads. Needs a recent sign-in |
| `POST`, `DELETE /api/v1/mcp-access/my-connections/{id}/ask-first` | the connection's person | Make the application ask before each change, or not. Not asking needs a recent sign-in |
| `POST /api/v1/mcp-access/my-connections/{id}/without-details`, `POST /api/v1/mcp-access/connections/{id}/without-details` | the connection's person; owner or administrator | Stop details of findings for one connection |
| `GET /api/v1/mcp-access/connections`, `DELETE .../{id}` | `ai:connections:manage` (owners and administrators) | Every connection in the organization |
| `GET /api/v1/mcp-access/confirmations/{id}`, `POST .../approve`, `POST .../deny` | the connection's person | Confirm or refuse a write action |
| `GET /api/v1/oauth/requests/{id}`, `POST .../approve`, `POST .../deny` | any member | The consent page's own calls. The request lists `access_levels` (`all`, `findings`, `propose`, `read`) with the scopes of each, and `approve` takes `access_level` |
| `POST /api/v1/oauth/requests/{id}/access-request` | any member | Ask administrators to approve a blocked application's publisher (5 new requests per member per day, 50 waiting per organization) |
| `POST /api/v1/oauth/requests/{id}/allow-publisher` | `settings:write` | Approve the publisher from the consent page |

Requests, approvals and declines are audited (`mcp_access_request.created`, `.approved`, `.denied`),
and policy changes as `mcp_settings.updated`. Platform operators see every AI application, with
counts only, and can block one everywhere in the admin console (**Settings > AI applications**,
which pages and searches by host or name).

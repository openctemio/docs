---
title: AI triage
parent: API
nav_order: 6
---

# AI triage

See how it works: [AI triage of findings](../how-it-works/remediation/ai-triage.md).

AI triage asks a large language model to assess a finding: a severity assessment with its
justification, exploitability, business impact, a false-positive likelihood and a summary. The
result is advice stored next to the finding; it does not change the finding's severity, status or
priority. AI triage never decides: at most it proposes a false positive for a person to approve
(see [False-positive proposals](#false-positive-proposals)).

Every AI result is a governed **suggestion** with provenance: what it would change, the evidence it
cites, and the model, prompt and data that produced it. Each organization chooses per use case
whether suggestions wait for a person or apply on their own, and risk-lowering changes always need
approval. See [AI suggestions and approval](../user-guide/ai-suggestions-and-approval.md),
[Organization settings > AI > AI settings: use cases](../user-guide/ai-use-cases.md) and
[Organization settings > AI > AI settings: data masking](../user-guide/ai-data-masking.md). Third-party AI agents follow the
[AI analyze contract](ai-analyze-contract.md).

An organization chooses the **AI source** in **Organization settings > AI > AI settings** (see
[AI](../user-guide/10-settings-and-integrations.md#ai)): the platform's provider, its own provider
(Claude, OpenAI, Gemini or a server at your own public https base URL, with a write-only
key) or off. `GET` and `PUT /api/v1/organization/settings/ai` read and change it (the `PUT` is a
partial change and answers `409` when another change was saved first), and
`POST /api/v1/organization/settings/ai/test` checks the connection with one tiny prompt that carries no
finding data. Saving needs an owner or administrator with `settings:write` and a recent sign-in, and
is audited without the key. (A "recent sign-in" on this page is a
[sensitive action](authentication.md#step-up-for-sensitive-actions): it is asked for only when the
organization turned that on.) An own provider is subject to the same consent, data-egress policy,
rate limit as platform mode; each result records the provider and model. Up to v0.38.3 the platform's monthly token cap
applies too. From v0.38.4 it does not: the organization sets its own monthly stop, or none.

Platform mode needs a provider set by the operator, in the platform console or with
`ANTHROPIC_API_KEY`, `OPENAI_API_KEY` or `GEMINI_API_KEY` (provider and model:
`AI_PLATFORM_PROVIDER` and `AI_PLATFORM_MODEL`, see
[Environment variables](../configuration/environment-variables.md)), and the AI triage module turned
on for the organization. When no model is named, a current model of the provider is used (from
v0.35.2): `claude-sonnet-5-6`, `gpt-6-luna` or `gemini-3.8-flash`. The API refuses to start while the removed `AI_TRIAGE_ENABLED` is set. Automatic triage of
new findings is an organization setting (platform defaults `AI_AUTO_TRIAGE_DEFAULT_ENABLED`, off,
and `AI_AUTO_TRIAGE_DEFAULT_SEVERITIES`, `critical,high`).

## Endpoints

All endpoints are on the tenant plane and take a console session. The `GET` endpoints also accept
an `oct_` key whose scopes include the permissions listed.

| Method and path | Purpose | Needs |
|---|---|---|
| `POST /api/v1/findings/{id}/ai-triage` | request a triage; body `{"mode": "quick"}` or `"detailed"` (default `quick`) | `findings:write` and `ai_triage:trigger` |
| `GET /api/v1/findings/{id}/ai-triage` | the latest result for the finding | `findings:read` (up to v0.36.x also `ai_triage:read`) |
| `GET /api/v1/findings/{id}/ai-triage/history` | earlier results (`page`, `per_page`) | `findings:read` (up to v0.36.x also `ai_triage:read`) |
| `GET /api/v1/findings/{id}/ai-triage/{triageId}` | one result | `findings:read` (up to v0.36.x also `ai_triage:read`) |
| `GET /api/v1/findings/ai-triage/config` | the organization's AI mode, provider, model, auto-triage settings and token usage | `findings:read` and `ai_triage:read` |
| `POST /api/v1/findings/ai-triage` | from v0.36.1: request up to 100 findings, all or none | `findings:write`, `findings:bulk_update` and `ai_triage:trigger` |
| `DELETE /api/v1/findings/{id}/ai-triage/request` | from v0.36.1: take your own waiting request back | `findings:write` and `ai_triage:trigger` |
| `DELETE /api/v1/findings/ai-triage/requests` | from v0.36.1: take all your waiting requests back | `findings:write` and `ai_triage:trigger` |
| `DELETE /api/v1/findings/{id}/ai-triage/waiting` | from v0.36.1: cancel a waiting analysis for everybody | owner or administrator with `settings:write` |
| `GET` and `PUT /api/v1/organization/settings/ai/queue` | from v0.36.1: what waits and runs; pause or continue (`{"paused": true}`) | owner or administrator with `settings:read` / `settings:write` |
| `GET /api/v1/findings/ai-triage/requests` | from v0.37.0: the findings you asked the AI about in the last 30 days, with where each stands | `findings:read` |
| `PUT /api/v1/findings/{id}/ai-triage/look` | from v0.37.0: note that you looked at an answer that differs from the finding and keep the finding as it is; one look counts for everybody | `findings:write`, a signed-in person who may open the finding |
| `POST /api/v1/findings/ai-triage/bulk` | **deprecated** (sunset 2027-01-15): the old path of the request for several findings | as `POST /api/v1/findings/ai-triage` |

Triage runs asynchronously. A request answers `202` with a job:

```bash
curl -X POST "https://openctem.example.com/api/v1/findings/$FINDING_ID/ai-triage" \
  -H "Authorization: Bearer $ACCESS_TOKEN" -H "Content-Type: application/json" \
  -d '{"mode":"quick"}'
```

```json
{ "job_id": "0b7e...", "status": "pending" }
```

Then read the result. `status` moves from `pending` to `processing` to `completed` or `failed`:

```json
{
  "id": "0b7e...",
  "status": "completed",
  "severity_assessment": "high",
  "severity_justification": "...",
  "risk_score": 7.8,
  "exploitability": "...",
  "exploitability_details": "...",
  "business_impact": "...",
  "priority_rank": 2,
  "false_positive_likelihood": 0.1,
  "false_positive_reason": "...",
  "summary": "...",
  "created_at": "2026-10-08T09:30:00Z",
  "completed_at": "2026-10-08T09:30:12Z"
}
```

Real-time progress is also pushed to the console over its WebSocket.

From v0.36.3 `GET /api/v1/findings/{id}/ai-triage` also returns `last_answer` while the newest run is
not completed.

From v0.37.0:

- a result names the person whose question it was (`given_by`; its `id` is absent when the account is gone) and, for readers
  with `ai_triage:read`, what the question was made with (`settings`: product version, provider, model, highest data class,
  kinds of masked values);
- a client of a pentest campaign gets no answers and cannot ask;
- asking again about a finding that has not changed is possible 3 times a day; then the answer says from when it works again;
- the model gets the same reachability, exploitation and asset facts as the finding's page. A result from before is marked
  `older_information`, and the page says **Asked with older information**. Nothing asks again by itself;
- the person who asked is told in the bell when the AI has ended.

The [AI check of many findings](../user-guide/ai-check.md) has its own endpoints under
`/api/v1/findings/ai-checks`.

## False-positive proposals

When a completed triage rates a **medium or low** finding at least 0.9 likely to be a false
positive, the platform opens a pending false-positive
[approval request](../user-guide/05-exposures-and-findings.md#approval-requests) for it:

- The request is made by `ai_triage`, not by a user, and its justification is the model's
  rationale. The console marks it **Proposed by AI triage**.
- The finding does not change until a person approves. Any approver may decide the request,
  since no person requested it; it is never approved automatically.
- Never for critical or high findings.
- From v0.36.1 only when the verdict quotes the code location and the model, asked a second time
  without the finding's own text, says the same. Otherwise the result is "unsure" and asks for a
  person. Findings without a code location get no request.
- Not repeated while a request for the finding is pending, or after a person rejected or canceled
  an AI proposal for it.
- Nothing is proposed when the model's output needed correcting or the finding contained text
  that looks like a prompt injection.
- From v0.36.1 nothing is proposed for a pentest finding, and the person who asked for the triage
  is checked again (active member, permissions, data scope) before a request is filed. The result
  then stays a suggestion, with the reason.

## Use-case settings

| Method and path | Purpose | Needs |
|---|---|---|
| `GET /api/v1/organization/settings/ai/use-cases` | the per-use-case mode (`off`, `suggest`, `auto_apply`), data class ceiling and minimum confidence | `settings:read` |
| `PUT /api/v1/organization/settings/ai/use-cases/{use_case}` | change one use case (`triage`, `remediation` or `summary`) | `settings:write` and the administrator role; a recent sign-in to turn on auto-apply or raise the ceiling |

`GET` and `PUT /api/v1/organization/settings/ai/auto-triage` read and change automatic triage of new
findings (administrators with `settings:read` or `settings:write`; turning it on or adding severities
needs a recent sign-in). With a use case off, a triage request is refused with `AI_USE_CASE_OFF`.

`GET` and `PUT /api/v1/organization/settings/ai/autonomy` pause the changes that AI agents make
without a person, and limit them per hour and per day (defaults 100 and 500, `null` is unlimited).
Reading needs `settings:read`. Changing needs the administrator role and `settings:write`.
Resuming, raising or removing a limit needs a recent sign-in.

## AI agents and analysis

An [AI agent](../user-guide/ai-agents.md) is a service account with an AI profile. It calls the same
finding commands as a person, and its changes go through the same approvals and audit.

| Method and path | Purpose | Needs |
|---|---|---|
| `GET /api/v1/ai/agents`, `GET /api/v1/ai/agents/{id}` | list AI agents or read one, with owners, preset, status and attestation date | `ai_triage:read` |
| `POST /api/v1/ai/agents` | create (name, description, preset `suggest` or `triage`, at least one accountable owner) | `service_accounts:manage` and a recent sign-in |
| `PUT /api/v1/ai/agents/{id}/owners`, `PUT .../preset` | change the accountable owners or the preset | `service_accounts:manage` and a recent sign-in |
| `PUT /api/v1/ai/agents/{id}/executor` | where it runs: `builtin` (the platform calls the model, the default) or `tenant_worker` (the organization's own AI workers) | `service_accounts:manage` and a recent sign-in |
| `POST /api/v1/ai/agents/{id}/reactivate` | resume a paused AI agent | `service_accounts:manage` and a recent sign-in |
| `POST /api/v1/ai/agents/{id}/disable` | the kill switch | `service_accounts:manage` |
| `POST /api/v1/ai/agents/{id}/suspend` | pause | an accountable owner, or `service_accounts:manage` |
| `POST /api/v1/ai/agents/{id}/attest` | confirm the AI agent is still right | an accountable owner or an administrator, and a recent sign-in |
| `DELETE /api/v1/ai/agents/{id}` | delete | `service_accounts:manage` and a recent sign-in |
| `GET /api/v1/findings/{id}/ai/runs`, `GET /api/v1/ai/runs/{id}` | the runs on a finding, and one run with its provenance | `findings:read` and `ai_triage:read` |
| `POST /api/v1/findings/{id}/ai/analyze` | one model call on the built-in executor, as an AI agent | `findings:read` and `ai_triage:trigger` |

`POST /api/v1/findings/{id}/ai/analyze` takes `kind` (`triage.v1`, `remediation.v1` or
`summary.v1`) and an optional `ai_agent_id`. The AI agent must be active (an active accountable
owner and a fresh attestation), the finding must be in its scope and in an owner's, and you must be
able to see the finding. The context holds only the fields the AI agent's data class ceiling allows,
masked with a per-run key; the output must satisfy the kind's schema (see the
[analyze contract](ai-analyze-contract.md)) before placeholders are mapped back.

The output becomes the AI agent's own commands: comments (the analysis, a remediation plan), a
confirmation and a severity raise when its preset allows, and approval or severity requests for
anything that lowers risk, which a person decides. A false-positive verdict or a severity downgrade
from an on-demand run is a comment, never a request, because the person who asked could approve it
as the second person. Output without evidence, with an unknown placeholder, from a context with
injection markers or under 0.5 confidence is a comment only. Every change re-reads the finding and
carries its row version, so a concurrent change by someone else is never overwritten. The response
lists the run and what the AI agent did with each item. The route is limited to 10 requests a minute per organization.

The organization's masking policy is read and changed with
`GET` and `PUT /api/v1/organization/settings/ai/masking` (owners and administrators; a recent
sign-in, audited), and `POST .../masking/preview` returns the exact masked context of one finding
(see [data masking](../user-guide/ai-data-masking.md)).

From v0.36.2 `POST .../masking/real-data` and `.../real-data/secrets` need `version`, the value of
`connection.version` from `GET .../masking`; without it, or after the connection changed, they answer
409. The connection test (`POST .../settings/ai/test`) answers with `models`, `model`, `window` and
`format`; the platform's (`POST /api/v1/admin/settings/ai/test`) takes the fields of the settings, or
no body for the saved ones, and answers 200 instead of 204.

AI triage is gated by the `ai_triage` module and the `ai_triage:*` permissions.

## Limits and data handling

- From v0.36.1 requests wait in a queue: at most 100 per person and 1,000 per organization. A
  request over that is refused as a whole with `429` `AI_QUEUE_FULL_PERSON` or
  `AI_QUEUE_FULL_ORG`. A second request for a finding that already waits or runs joins it.
  Before v0.36.1 the limit was 10 requests a minute per organization.
- Use of the platform's AI is limited by the organization's monthly token limit (2,000,000 by default,
  `AI_TRIAGE_BUDGET_DEFAULT_TOKENS`). From v0.36.3 a platform administrator can set another limit
  for one organization. When the monthly count cannot be read, automatic triage waits and an AI
  agent's own run is refused (`budget_unavailable`).
- An answer that was cut off (`answer_cut`) or that the provider declined (`content_blocked`) is no
  result: nothing of it is kept, and its tokens count toward the monthly limit (from v0.35.2).
  From v0.36.4 an answer longer than 256 KB is not used either and ends as cut off.
- When the provider does not have the configured model, the triage fails with `model_not_available`
  (the organization's own provider) or `platform_model_not_available`, and `llm_model` names the
  model (from v0.35.2). The setting itself is never changed.
- The finding's details are sent to the configured model provider, with hosts, addresses, people
  and secrets replaced by placeholders first (see
  [data masking](../user-guide/ai-data-masking.md)). Decide on the provider with that in mind.

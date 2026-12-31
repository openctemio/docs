---
title: AI triage of findings
parent: Remediation flows
grand_parent: How it works
nav_order: 10
description: How a finding is sent to an AI model for triage, which checks run before and after the call, and why the answer stays a suggestion.
---

# AI triage of findings
{: .no_toc }

**AI triage** asks a language model for an assessment of one finding:
severity, exploitability, business impact, how likely it is a false positive,
and remediation steps. A person clicks the button, an automation asks for it,
or new findings are queued automatically when your organization turned that
on. The answer is shown on the finding as a suggestion. It never changes the
finding's severity, priority or status by itself.

1. TOC
{:toc}

## The flow

```mermaid
sequenceDiagram
  autonumber
  actor U as Member, automation or auto-triage
  participant P as Platform
  participant Q as Triage queue
  participant W as Triage worker
  box Outside the platform
    participant M as AI provider
  end
  U->>P: AI triage on a finding
  P->>P: permission, your data scope, queue limits
  P->>P: AI turned on? provider set up? triage use case not off?
  P->>P: AI data policy: pentest TLP and campaign opt-out
  P->>P: one triage per finding at a time,<br/>nothing changed: show the last result
  P->>Q: queued (you see Queued...)
  W->>Q: take the job
  W->>W: same checks again, monthly token allowance
  W->>W: build the prompt: only fields your data class allows,<br/>untrusted text fenced, secrets redacted
  W->>M: one call over the SSRF-safe client
  M-->>W: answer
  W->>W: validate the answer, flag injection or coerced output
  W->>P: result stored, timeline entry, audit, live update
  opt auto-apply on, confident false positive on a medium or low finding<br/>that quotes the code and holds when asked again
    W->>P: pending false-positive request for a person
  end
```

1. The button needs the **Trigger AI Triage** permission
   (`ai_triage:trigger`) and the **Update Findings** permission
   (`findings:write`). The finding must be in your data scope. From v0.36.1
   requests wait in a queue: at most 100 of yours and 1,000 of your
   organization at a time. Two people who ask for the same finding share one
   analysis. When nothing about the finding, the model or the data settings
   changed, you see the last result; **Re-analyze** asks the model
   again (from v0.37.0 at most 3 times a day for a finding that has not changed).
2. Nothing is sent until an organization owner or administrator turns AI on
   in **Organization settings > AI > AI settings** (**Provider** tab). The source is **Platform AI**
   (the provider the platform administrator set up) or **Own provider** (your
   organization's key and model). The **Use cases** tab can turn triage off.
3. The AI data policy keeps a pentest finding on the platform when its
   campaign's TLP is above your organization's limit for AI, or the campaign
   lead turned AI assistants off. A bug bounty report is sent only when a
   person asks.
4. The worker checks everything again right before the call, so turning AI
   off or raising a campaign's TLP stops jobs that are already queued.
5. Only the finding fields within the triage use case's data class are sent
   (by default no code snippet). A leaked secret's code line is never sent,
   and secrets in its description are redacted. Finding text is wrapped as
   untrusted data the model is told not to follow.
6. The answer is checked against a fixed shape. Output that had to be
   corrected, or a finding whose text tries to steer the model, marks the
   result **needs review**: it is audited and starts nothing else.
7. In **Suggest** mode (the default) the result card is all that happens. In
   **Auto-apply** mode, a confident false-positive verdict (at least 0.9) on a
   medium or low finding opens a pending false-positive request. A person
   approves or rejects it; it is never made for critical or high findings.
   From v0.36.1 a request is filed only when the answer quotes the code
   location and the model, asked a second time without the finding's own text,
   says the same. Otherwise the result is marked **needs review** and the
   timeline says why. Findings without a code location (web, network, most
   imports) get no request.
   From v0.36.1 no request is filed for a pentest finding (it is decided in
   its campaign), and the person who asked is checked again first: still an
   active member, still allowed, the finding still in their data scope. If
   not, the result stays a suggestion and the card says why.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| AI is off for your organization | The button explains it; 403 `AI_DISABLED` | An owner or administrator turns AI on in Organization settings > AI > AI settings |
| No platform provider is set up | 503 `AI_PLATFORM_NOT_CONFIGURED` | The platform administrator sets up a provider in the console |
| Your own provider is not allowed by the platform | 403 `AI_OWN_PROVIDER_NOT_ALLOWED` | Switch to Platform AI, or ask the platform administrator |
| Triage is off in the Use cases tab | 403 `AI_USE_CASE_OFF` | An owner or administrator turns the triage use case on |
| The finding is kept back by the AI data policy | 403 `AI_POLICY_RESTRICTED` | The campaign lead or an administrator changes the TLP or the opt-out |
| A triage of the finding already waits or runs | From v0.36.1 you join it and get the same result; before, 409 | Wait for the result |
| The monthly token allowance is used up (from v0.38.4 not for an organization on its own AI key, unless it set its own stop) | From v0.36.1 the request waits until there is allowance again; before, it failed | Wait for next month, or ask the platform administrator for a higher limit |
| The provider no longer has the model (from v0.35.2) | Failed: the message names the model | An owner or administrator chooses another one in Settings > AI; for Platform AI, the platform administrator does it in the console |
| The answer was cut off (from v0.35.2) | Failed: nothing was kept | Try again, or use another model |
| The provider is away or overloaded | From v0.36.1 the request waits and is sent when the provider answers again; before, it was retried up to 3 times, then failed | Nothing; after 24 hours of waiting it ends and you request it again |
| You turn AI or the triage use case off, or pause AI work, while the model answers (from v0.36.2) | The answer is kept as a suggestion and says why; no request is filed and no automation starts. Its tokens count | Turn AI on again and apply it by hand, or ignore it |
| The provider answers one finding with a server error or as overloaded (from v0.36.2) | That request is tried again behind the others, a little later each time | Nothing |
| The model gave no answer in time | From v0.36.1 it is sent once more, later | Try again, or raise the platform's time limit (`AI_TIMEOUT_SECONDS`) |
| The model is busy with other questions | The request stays queued and is answered in turn (from v0.36.1) | Wait |
| A started analysis does not end | Failed: stuck timeout | Request it again |

## Security

- The finding, the triage result and every check are limited to your
  organization. Results are read only by members who may see the finding.
- The provider key is encrypted, never shown again and never in the audit
  log. Your own provider's base URL must be a public https address; the
  platform connects through its SSRF-safe client and does not follow
  redirects.
- The data class ceiling and the pentest TLP policy decide what leaves the
  platform. Triage masks the finding's text by your
  [data masking](../../user-guide/ai-data-masking.md) settings, as AI agents
  do; secrets are not sent. Only when an administrator allowed real data for a
  model you run (a server at an address you entered, or a platform model marked
  as internal) do names, addresses and code go as they are, and secret values
  only after a second switch. A leaked secret's code line is never sent.
- Requests, completions, failures, needs-review results and spent budgets are
  in the audit log. The timeline shows when triage was asked for and what it
  said.

## Related

- [AI suggestions and approval](../../user-guide/ai-suggestions-and-approval.md)
- [Organization settings > AI > AI settings: use cases](../../user-guide/ai-use-cases.md)
- [Organization settings > AI > AI settings: data masking](../../user-guide/ai-data-masking.md)
- [Settings and integrations: AI](../../user-guide/10-settings-and-integrations.md#ai)
- [AI triage API](../../api/ai-triage.md)
- [AI agents and approvals](ai-agents.md)

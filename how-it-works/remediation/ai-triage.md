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
or findings added one by one (by hand or over the API) are queued
automatically when your organization turned that on. The answer is shown on
the finding as a suggestion. It never changes the finding's severity,
priority or status by itself.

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
  P->>P: permission, on the list of who can use AI,<br/>your data scope, queue limits
  P->>P: AI turned on? provider set up? triage use case not off?
  P->>P: AI data policy: pentest TLP and campaign opt-out
  P->>P: one triage per finding at a time,<br/>nothing changed: show the last result
  P->>Q: queued (you see Queued...)
  W->>Q: take the job
  W->>W: same checks again, token allowance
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
   (`findings:write`). You must also stand on the list
   **Settings > AI > Who can use AI**, owners and administrators included;
   at first nobody does. The finding must be in your data scope. Requests
   wait in a queue: at most 100 of yours and 1,000 of your organization at a
   time.
   Two people who ask for the same finding share one analysis. When nothing
   about the finding, the model or the data settings changed, you see the last
   result; **Re-analyze** asks the model again, at most 3 times a day for a
   finding that has not changed.
2. Nothing is sent until an organization owner or administrator turns AI on
   in **Settings > AI > AI settings** (**Provider** tab). The source is **Platform AI**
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
   Every result says **Real**, **Likely false positive** or **Cannot tell**.
   The platform decides which, by the evidence the answer quotes.
7. In **Suggest** mode (the default) the result card is all that happens. In
   **Auto-apply** mode, a confident false-positive verdict (at least 0.9) on a
   medium or low finding opens a pending false-positive request. A person
   approves or rejects it; it is never made for critical or high findings.
   The request is filed only when all of this holds; otherwise the result
   stays a suggestion and the finding says why:
   - the answer quotes the code location and the evidence of a false positive.
     For a finding without a code location (web, network, most imports) a
     person files the request;
   - the model, asked a second time without the finding's own text, says the
     same;
   - it is no pentest finding: those are decided in their campaign;
   - the person who asked is still an active member who may ask, with the
     finding in their data scope;
   - AI is still on, and neither AI work nor automatic changes are paused.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| You are not on the list of who can use AI | 403 `AI_ACCESS_REQUIRED` | An owner or administrator adds you in Settings > AI > Who can use AI |
| AI is off for your organization | The button explains it; 403 `AI_DISABLED` | An owner or administrator turns AI on in Settings > AI > AI settings |
| No platform provider is set up | 503 `AI_PLATFORM_NOT_CONFIGURED` | The platform administrator sets up a provider in the console |
| Your own provider is not allowed by the platform | 403 `AI_OWN_PROVIDER_NOT_ALLOWED` | Switch to Platform AI, or ask the platform administrator |
| Triage is off in the Use cases tab | 403 `AI_USE_CASE_OFF` | An owner or administrator turns the triage use case on |
| The finding is kept back by the AI data policy | 403 `AI_POLICY_RESTRICTED` | The campaign lead or an administrator changes the TLP or the opt-out |
| A triage of the finding already waits or runs | You join it and get the same result | Wait for the result |
| An AI agent that somebody connected checks the finding now | 409 `AI_AGENT_ON_IT` | Wait, or the person who gave it the work stops it |
| The month's tokens are used up: the platform's allowance on Platform AI, or the stop your organization set for its own key | The request waits until there is allowance again, at most 24 hours | Wait for next month, or ask for a higher limit: the platform administrator for Platform AI, an owner or administrator for your own key |
| The provider no longer has the model | Failed: the message names the model | An owner or administrator chooses another one in AI settings; for Platform AI, the platform administrator does it in the console |
| The answer was cut off | Failed: nothing was kept | Try again, or use another model |
| The provider is away or overloaded | The request waits and is sent when the provider answers again | Nothing; after 24 hours of waiting it ends and you request it again |
| Somebody turns AI or the triage use case off, or pauses AI work, while the model answers | The answer is kept as a suggestion and says why; no request is filed and no automation starts. Its tokens count | Turn AI on again and apply it by hand, or ignore it |
| The provider answers one finding with a server error | That request is tried again behind the others, a little later each time | Nothing |
| The model gave no answer in time | It is sent once more, later | Try again, or raise **Time for an answer** of the connection |
| The model is busy with other questions | The request stays queued and is answered in turn | Wait |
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
- [Settings > AI > AI settings: use cases](../../user-guide/ai-use-cases.md)
- [Settings > AI > AI settings: data masking](../../user-guide/ai-data-masking.md)
- [Settings and integrations: AI](../../user-guide/10-settings-and-integrations.md#ai)
- [AI triage API](../../api/ai-triage.md)
- [AI agents and approvals](ai-agents.md)

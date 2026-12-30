---
title: "Organization settings > AI > AI settings: use cases"
parent: User guide
nav_order: 10.5
---

# Organization settings > AI > AI settings: use cases

**Organization settings > AI > AI settings > Use cases** decides, for each kind of AI result, whether it waits for a person or
applies on its own, and how much data the AI may see. Owners and administrators open it under
Organization settings > AI > AI settings and change it there; anyone with the `settings:read` permission can read the same
settings through the API.

Nothing runs until AI is turned on for the organization (see
[AI](10-settings-and-integrations.md#ai)). Until then every use case is off whatever its mode.
After you consent, a use case you have not touched is in **Suggest** mode.

## Use cases

| Use case | What it produces |
|---|---|
| **Triage** | A verdict (real issue, likely false positive, needs information) and a severity assessment. |
| **Remediation steps** | Steps to fix the finding, added to its record. |
| **Summary** | A short plain-language summary of the finding. |

## Settings per use case

**Mode**

| Mode | Behaviour |
|---|---|
| **Off** | The use case does not run. |
| **Suggest** | Results wait for a person: they appear on the finding with the AI badge (the AI triage result, or the AI agent's comment) and change nothing until someone acts on them. |
| **Auto-apply** | Results that only add information apply at once, with the AI badge: a verdict that confirms a new finding, remediation steps, a summary. |

Auto-apply never applies a severity change, a risk-lowering change, or a result flagged for
review. A higher severity stays a suggestion; a lower severity becomes a severity request; a
false-positive verdict becomes an approval request. An [AI agent](ai-agents.md) writes remediation
steps and summaries as comments in both modes. A person decides each request. See
[AI suggestions and approval](ai-suggestions-and-approval.md#why-risk-lowering-always-needs-approval).

**Most sensitive data sent** is the data class ceiling:

| Class | Includes |
|---|---|
| **Public** | Public ids such as CVE, CWE, OWASP, KEV and EPSS values. |
| **Internal** (the default) | Title, description, severity, score, source, tool, file and line, exposure, asset name, type and criticality. |
| **Restricted** | Also the code snippet. |
| **Stays in your organization** | Anything not classified: never sent. |

**Restricted belongs to one AI connection.** It can be chosen for your organization's own AI provider, or for the platform's
AI when a platform administrator has marked it as internal. The choice counts for the provider, address and model it was made
for. When one of them changes, or the mark is removed, **Internal** is sent until an owner or administrator chooses
**Restricted** again. The page then says that Restricted is off. Going back to the earlier connection does not bring the choice
back. A new API key changes nothing.

Fields above the ceiling are withheld and recorded as withheld in the run's provenance (see [AI suggestions and approval](ai-suggestions-and-approval.md#what-is-sent)).
A finding for a leaked secret never sends its snippet, whatever the ceiling.

**Minimum confidence to auto-apply** is between 0.50 and 0.99 (default 0.85). A result below it
stays a suggestion. It is used only in **Auto-apply**.

If nothing in a finding is within the ceiling (for example **Public** and the finding has no CVE,
CWE or OWASP id), AI triage sends nothing and says so.

## Who can change it, and when you sign in again

Saving needs an owner or administrator with the `settings:write` permission. Turning
**Auto-apply** on, raising the ceiling (also from **Public** to **Internal**, and while the use case is off), or lowering the minimum confidence while
**Auto-apply** is on also needs a recent sign-in, so you may be asked to sign in again. These
changes are recorded in the audit log (`ai_use_case.updated`) as critical events, and every owner
and administrator is told. Turning a use case off or back to **Suggest**, or lowering the ceiling,
applies at once.

## Changes without a person

The same tab has the card **Changes without a person**. When a use case is on **Auto-apply**, an AI
agent may confirm a finding by itself; lowering risk always waits for a person. An owner or
administrator limits how many such changes happen (**At most per hour**, default 100, and **At most
per 24 hours**, default 500) or stops them at once with **Pause now**. Beyond a limit, or while
paused, the AI agent writes its verdict as a comment for a person.

## Automatic downgrade

OpenCTEM watches how people treat each use case. It counts the decisions people made on the
requests the AI filed since **Auto-apply** was last turned on (false-positive and severity
requests), the last 50 at most. When rejections reach 20 percent (and there are at least 10
decisions), the use case falls back to **Suggest**. The page says when and why, and an audit entry
`ai_use_case.downgraded` is written.

Today only **Triage** files requests, so only it can fall back.

Only an owner or administrator can turn it back on: choose **Turn auto-apply back on**, which clears
the downgrade. Check first why people were overriding the results.

## API

`GET /api/v1/organization/settings/ai/use-cases` and
`PUT /api/v1/organization/settings/ai/use-cases/{use_case}` (`triage`, `remediation` or `summary`).
A request for AI triage while **Triage** is off is refused with `AI_USE_CASE_OFF`. Choosing `restricted` where it cannot be
chosen answers `400 AI_RESTRICTED_NEEDS_OWN_PROVIDER`.
See `server/docs/architecture/ai-analysis.md` in the
[openctem repository](https://github.com/openctemio/openctem).

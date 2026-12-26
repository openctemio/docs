---
title: "Organization settings > Organization > AI: data masking"
parent: User guide
nav_order: 10.6
---

# Organization settings > Organization > AI: data masking

Before OpenCTEM sends a finding to an AI model, it replaces your real hosts, addresses, people and
other identifiers with typed placeholders (from v0.36.1 you can allow real data for
[a model you control](#real-data-for-a-model-you-control)). The model reasons on `HOST_4K2QA` and
`IP_PRIV_7M3XB`, and OpenCTEM turns the placeholders in its answer back into real values. The
mapping never leaves the platform.

An AI agent's analysis, AI triage, the [assistant](../api/assistant.md) and the preview below are
masked this way. Applications connected over [MCP](../api/mcp.md) are not: they get the data itself,
with secrets redacted, and send it to their own model. AI triage applies the
same masking policy, and fields above the use case's data ceiling are withheld. The **Organization settings > Organization > AI** page (**Limits and data** tab, **Data masking**) has been in the console since v0.16.0. The policy is
also read and changed through the API (`GET` and `PUT /api/v1/organization/settings/ai/masking`,
and `POST .../masking/preview`).

## What is masked

| Value | Becomes | Can be turned back |
|---|---|---|
| Domain you own | `DOMAIN_...` (labels in front stay unless you mask them) | yes |
| Internal host name | `HOST_...` | yes |
| IP address, network | `IP_PUB_...`, `IP_PRIV_...`, `CIDR_...`, keeping its class and prefix length | yes |
| E-mail address | `EMAIL_...` | yes |
| People of the finding | `USER_...` | yes |
| URL parameters and ids in paths | `PARAM_...`, `ID_...` | yes |
| Organization name and your extra terms | `ORG_...` | yes |
| Ticket ids such as `KEY-123` | `TICKET_...` | yes |
| **Secrets**: passwords, tokens, private keys, cookies, session ids, `Authorization` values | `SECRET_n` | **never** |

The same value gets the same placeholder inside one analysis, and a different one in the next
analysis or another organization, so placeholders cannot be linked across runs. Public identifiers
(CVE, CWE, advisory ids) are left alone.

## Secrets are never sent

Unless you turn on **Secret values too** for [a model you control](#real-data-for-a-model-you-control) (from v0.36.1), a secret is replaced before anything is sent, is never stored in the mapping and is never turned
back, even if the model repeats the placeholder. The model only learns its type and length
(`SECRET_1: API token, 40 chars`). A leaked-secret finding does not send its code snippet at all.

## Your settings

**Organization settings > Organization > AI > Limits and data > Data masking** (owners and administrators; changing it needs a recent sign-in):

- **Per-class switches** for **Host names and domains**, **IP addresses and networks**,
  **E-mail addresses**, **User names**, URL ids and parameters, **Organization names** and
  **Ticket ids**. All are on by default. Turning one off leaves that class readable in internal
  data. **Secrets** are shown as always masked and locked, and restricted data (code snippets) is
  always fully masked, whatever is set here.
- **Mask subdomain labels too.** By default the labels in front of your domain stay readable
  (`payroll.DOMAIN_K3F9QA`); this switch masks them too.
- **Masked terms.** Up to 200 words of 3 to 128 characters, such as a customer or project code
  name, that are always masked as `ORG_...`.

Saving asks for a recent sign-in, and a change that masks less asks for confirmation first
(**Mask less?**).

A class added in a later version is masked by default. Every change is a high-severity audit
event, flagged when it makes masking looser; the term values themselves are never logged.

## Real data for a model you control

From v0.36.1 one connection can get findings as they are: names, addresses, people and code.
Masking stays on for every other connection, and nothing changes until an owner or administrator
turns this on. It is possible for two models only:

- **your own model**, when your **Own provider** is a
  [server or gateway of your own](10-settings-and-integrations.md#ai-server-of-your-own) (before
  v0.36.2 an OpenAI-compatible server);
- **the platform's model**, when the platform administrator has
  [marked it as internal](../console/settings.md). The page shows who runs it, never its address.

Turn it on:

1. Open **Organization settings > Organization > AI > Limits and data > Data masking**.
2. Turn on **Send real data to this model**. Read where the data goes, confirm that the model runs
   under your control (for the platform's model, that you agree the named operator gets your data),
   and choose **Send**. A recent sign-in is asked for.
3. Only if the model needs them, turn on **Secret values too**. Passwords, keys and tokens found in
   the title or description of a finding then go to the model (from v0.36.2; those in lines of code
   go to no model). OpenCTEM removes them from every answer before it is stored or
   shown, but a model that changes a secret before repeating it is not recognised. The code of a
   leaked-secret finding is still not sent.

Turning either off is one click and applies from the next call. Turning it on is recorded as a
critical audit event and the other owners and administrators are told. It ends by itself when the
provider, the address or the AI source changes (from v0.36.2 also the model, the sign-in, the
certificate authority or the extra headers), or when the internal mark is removed; it does not
come back when the model is marked again. From v0.36.2, when somebody else changed the connection
after you opened the page, turning either on is refused with **The connection has changed. Look at
it again.** The data class limit and your AI data policy still decide
which fields are sent.

## Credentials in a finding's code

From v0.36.2, in the code of a finding, a value that stands after a name such as `password`,
`token`, `secret` or `api_key` is masked, with and without quotes, in configuration files, scripts
and source code. The name and the rest of the line stay readable. This covers the finding, its data
flow, sources, evidence and proposed fix, in the console and in what goes to a model, and also
findings that are already stored. The server does it, so sensors and CI jobs need no update.

A value with an unusual form, or without a name, can still be visible. Keep credentials out of code.

From v0.36.4 text that leaves the platform (tickets, notifications, AI prompts, answers to AI
applications) and the log also hide a value behind a longer name, such as `DB_PASSWORD=` or
`aws_secret_access_key =`, and an access token that stands as the user name in a link. What is no
secret stays readable: `password: required`, a reference such as `${DB_PASSWORD}`, the path of a
secret file. When secret values may be sent to your own model, its answer hides them also when the
model shortens, splits or encodes them.

## What the scanner recorded

From v0.36.3 one connection can read the request and answer, the output of the tool and the package
versions of a finding, so that AI can tell a real finding from a false positive. It is off until an
owner or administrator turns on **Send what scanners recorded**, after a recent sign-in. Another
provider, address, model or sign-in turns it off.

Cookies, tokens, passwords and the bodies of a sign-in are removed first, for every model. What
cannot be cleaned safely is left out, and a leaked secret never sends any of it. A long text keeps
the part the check matched.

From v0.36.3 AI also reads the scanner's message about a finding in code (when the organization lets
lines of code be sent) and the advice on the fix. In lines of code, names such as `req.query.name`
are no longer taken for hosts; your own names, and text in strings, comments and configuration files,
are masked as before.

## Preview

**Preview** takes a **Finding id** (a finding you can read) and shows **What the model gets**, as
plain text, under the saved policy: the **Placeholders**, each with its class only and never its
value, and the **Fields sent** and **Fields withheld**. Nothing goes to a model and the mapping is
discarded. Use it after changing a switch or adding terms. Previewing is audited. If the
organization's or the asset's name cannot be read, the preview (and an AI run) stops instead of
sending text in which those names are not masked.

## What stays on the platform

The mapping and its key are encrypted and kept for 7 days by default (`AI_MASK_MAP_TTL`, see
[Environment variables](../configuration/environment-variables.md)), then purged, and are deleted
with the organization. Another organization's analysis can never be read or resolved. A placeholder
the platform did not issue is never resolved: an answer that contains one is stored for review and
never applied.

## Residual risk

Masking lowers the risk of sending data to a provider; it does not remove it.

- **Context can still identify you.** Product names, versions, paths, error messages or a rare
  combination of technologies can point to an organization for someone who knows it. The data
  class ceiling and your consent to AI remain the main controls.
- Subdomain labels stay readable unless you mask them.
- Detection is pattern based. A host inside an encoded blob or an unusual name may be missed.
  The finding's own identifiers are always masked; free text is best effort.
- Lengths and counts stay visible, such as the number of hosts or the length of a secret.

## Related

- [Organization settings > Organization > AI: use cases](ai-use-cases.md)
- [Organization settings > Organization > AI: AI agents](ai-agents.md)
- [Organization settings > Organization > AI: knowledge sources](ai-knowledge-sources.md)
- [AI suggestions and approval](ai-suggestions-and-approval.md)
- Design: `server/docs/architecture/ai-context-masking.md` in the
  [openctem repository](https://github.com/openctemio/openctem)

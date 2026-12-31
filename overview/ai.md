---
title: AI in OpenCTEM
parent: Overview
nav_order: 5
redirect_from:
  - /overview/ai-agents/
description: What AI does in OpenCTEM, what it never does by itself, what data leaves your platform and how to start.
---

# AI in OpenCTEM
{: .no_toc }

AI is optional. It helps people read and sort findings. People decide. Scanning, ranking and
remediation work without it.

1. TOC
{:toc}

---

## What it does

| Part | What you get | State at install |
|---|---|---|
| [AI triage](../user-guide/ai-suggestions-and-approval.md) | A second opinion on one finding: severity, how likely it is a false positive, steps to fix. It can also run on new findings by itself. | Off |
| [AI agents](../user-guide/ai-agents.md) | An account of its own that analyzes a finding, comments on it and asks people for a decision. Named owners answer for it. | None exists |
| [Assistant](../api/assistant.md) (from v0.36.1) | Answers questions from the data you can read. Used through the API; the console has no screen for it yet. | Off |
| [Your own assistant](../user-guide/12-connect-an-ai-assistant.md) | Claude or another MCP client reads your data with your rights and uses its own model. | On for approved applications; nothing connects until a person allows it |

To see how your own agent checks a finding, with or without Jira, read
[Work with your own AI agent](../user-guide/work-with-your-ai-agent.md).

The first three use the language model your installation or organization chooses. The last one
does not: the model belongs to the application you connect.

[Knowledge sources](../user-guide/ai-knowledge-sources.md) let you add notes, such as runbooks,
that AI agents can cite.

## What it never does by itself

- It never changes a severity or a priority.
- It never approves a request.
- It never lowers risk. A false positive, an accepted risk or a lower severity is a request that a
  person decides.
- It never connects to a target. A retest is done by your sensors, inside your scope.
- An AI agent never gets the right to delete, export, reveal secrets, change many records at once
  or change settings.

When a [use case](../user-guide/ai-use-cases.md) is set to **Auto-apply**, AI may add remediation
steps or a summary, confirm a new finding, and file a false positive request. The default is
**Suggest**: nothing on a finding changes.

## What data leaves, and how to keep it inside

**Nothing goes to a language model until an owner or administrator turns AI on.**

By default a triage sends the title, description, severity, score, source, tool, file path and line,
and facts about the asset. It does not send code. Before anything is sent, host names, addresses,
e-mail addresses, people and other identifiers are replaced by placeholders, and secrets are
removed. You can see exactly what the model gets with
[**Preview**](../user-guide/ai-data-masking.md#preview).

Masking lowers the risk. It does not remove it: product names, versions, paths and error texts stay
readable and may point to your organization. Read
[what masking does not catch](../user-guide/ai-data-masking.md#residual-risk).

An application connected over MCP is different. Its data is **not** masked: secrets are redacted and
the rest goes to that application's model. The description, code and recorded requests of a finding go
only when an administrator and the person [allow it](../user-guide/what-your-ai-app-can-do.md#details-and-evidence-of-findings). An administrator limits or turns off these connections
in [the assistant policy](../user-guide/12-connect-an-ai-assistant.md#the-policy-fields).

To keep everything in your own network:

1. The platform administrator sets the platform AI provider to a server of your own
   and turns on **Allow private addresses** ([console settings](../console/settings.md)). An
   organization's own provider must be a public https address.
2. Organizations choose **Platform AI**.
3. Optional, from v0.36.1: the administrator marks the model as internal, and each organization may
   then [send it real data](../user-guide/ai-data-masking.md#real-data-for-a-model-you-control).
4. Do not connect assistants that use a model outside your network, or turn them off.

## Providers

Anthropic Claude, OpenAI, Google Gemini, or a server or gateway at your own address. From v0.36.2
that server can speak the OpenAI chat completions, OpenAI Responses, Anthropic Messages or Gemini
format (before v0.36.2 OpenAI chat completions only), and Azure OpenAI, Amazon Bedrock, Vertex AI,
Mistral, Cohere, DeepSeek, Groq and OpenRouter can be chosen by name. Models that think before they
answer work too. See [a server or gateway of your own](../user-guide/10-settings-and-integrations.md#ai-server-of-your-own).
The platform administrator sets one provider for everybody; an organization may use its own key if
the administrator allows it.

## How to start

1. The platform administrator sets up a provider in the console, or an organization adds its own.
2. In **Organization settings > AI > AI settings**, tab **Provider**, turn on AI triage for the
   organization and run **Test connection**.
3. Open the masking **Preview** for one finding and check what would be sent.
4. Leave the use cases on **Suggest**.
5. Open a finding and press **AI triage**.

On the platform's AI, costs are bounded by a monthly token limit per organization. From v0.38.4 an organization on its own
AI key or AI worker is not under that limit, and sets its own monthly stop if it wants one
([AI settings](../user-guide/10-settings-and-integrations.md#ai)).

## Read next

| You want to | Page |
|---|---|
| Set it up | [AI settings](../user-guide/10-settings-and-integrations.md#ai), [use cases](../user-guide/ai-use-cases.md), [data masking](../user-guide/ai-data-masking.md) |
| Understand a result | [AI suggestions and approval](../user-guide/ai-suggestions-and-approval.md), [how triage works](../how-it-works/remediation/ai-triage.md) |
| Run AI agents | [AI agents](../user-guide/ai-agents.md), [how they work](../how-it-works/remediation/ai-agents.md) |
| Connect Claude or another assistant | [Connect an AI assistant](../user-guide/12-connect-an-ai-assistant.md), [data and assistants](../identity/access/ai-assistants-and-data.md) |
| Use the API | [AI triage](../api/ai-triage.md), [assistant](../api/assistant.md), [MCP server](../api/mcp.md), [analyze contract](../api/ai-analyze-contract.md) |

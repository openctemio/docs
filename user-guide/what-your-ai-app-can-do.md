---
title: What your AI app can do
parent: User guide
nav_order: 12.05
description: What you can ask an AI application connected to OpenCTEM, what it may change, when it asks you first, and what is recorded.
---

# What your AI app can do
{: .no_toc }

You ask in your own words. The application picks the tools. You do not need to know their names: they
are here for people who check a log or write their own AI agent. Arguments and answers are in the
[MCP server reference](../api/mcp.md#tools).

The column **From** says which version you need. Older versions do not have the part.

1. TOC
{:toc}

## Find out

| You ask | Tools | From |
|---|---|---|
| Which findings are open, urgent, new, or on this server? How many are open for each severity? | `list_findings`, `finding_stats` | all |
| The same, through a view I saved on the Findings page | `list_saved_views`, `list_findings` | v0.38.0 |
| Tell me about this finding. Why is it a priority? What can I do with it? | `get_finding`, `explain_finding_priority`, `list_finding_transitions` | all |
| Is this finding real? (description, code, recorded requests) | `get_finding`, when [details are allowed](#details-and-evidence-of-findings) | v0.38.0 |
| Does this CVE touch us, and what do we upgrade to? | `get_vulnerability` | v0.38.0 |
| Which CVEs are most dangerous for us? | `list_active_cves`; `list_vulnerabilities` with every filter of the page | all; v0.38.0 |
| Which machines do we have? What runs on this one, and which team owns it? | `search_assets`, `list_assets`, `get_asset` | all; teams and technologies v0.38.0 |
| How could an attacker reach our important systems? | `get_exposure_chains` | all |
| What new threat concerns us? | `list_threats`, `get_threat` | v0.38.0 |
| Did we see this indicator? What is known about this threat group? | `list_indicators`, `list_threat_actors` | v0.38.0 |
| Which of our accounts appeared in a leak? (names and counts, never a password) | `list_leaked_accounts` | v0.38.0 |
| How do we do this here? | `search_knowledge`: the approved knowledge of your organization and your teams, never a restricted folder | v0.38.0 |
| How fast do we fix, and is it getting better? | `get_program_figures` | v0.38.0 |
| Where do we stand on compliance? | `compliance_posture` | all |
| What did our organization's own AI say about a finding? | `get_ai_answer`, `list_ai_questions` | v0.38.0 |

"Nothing found" means nothing that this connection can see. It does not prove that you are safe.

## Get through your day

| You ask | Tools | From |
|---|---|---|
| What needs me today? | `my_work` | all; more than pentest campaigns from v0.37.0 |
| What changed on my findings since last time? | `my_work` | v0.38.0 |
| Which remediation tasks are mine, and what is in this one? | `list_tasks`, `get_task` | v0.38.0 |
| Which fix solves the most findings? | `list_remediation_groups` | all |
| Was my request decided? | `get_status` | v0.38.0 |

## Work on a pentest

You see only campaigns you are a member of, also as an administrator.

| You ask | Tools | From |
|---|---|---|
| Show my campaigns, their rules and their findings | `list_campaigns`, `get_campaign`, `list_campaign_findings`, `get_pentest_finding` | all |
| How are the retests going? | `list_retests` | all |
| Help me write the report | `campaign_report_stats`, `list_finding_templates`, and four [prompts](../api/mcp.md#prompts) | all |
| May I test this target? | `check_scope` | all |

## Change something

An application never gets more than you may do yourself. It cannot approve or reject anything, close a
finding, lower a severity, read a password or change settings.

| You ask | Tool | What happens | From |
|---|---|---|---|
| Write a comment | `add_finding_comment` | Saved at once when you allowed **Everyday work** or **Work for you**. Otherwise you confirm each one, as on v0.37.0. A comment that the client of a pentest will read always waits for you | all |
| Confirm that this finding is real | `update_findings` | **You always confirm it.** The page shows the finding, its status before and after, and what follows: ticket updates, your automations, and whether it can be undone. One finding at a time | v0.38.2 |
| Start work on this finding | `update_findings` | The same. Whoever fixes findings can start those assigned to them | v0.38.2 |
| Say that I fixed these findings | `report_fix` | **You always confirm it.** The page shows the findings and what follows: a check, ticket updates, your automations. The findings stay open until the fix is checked. At most 200 at a time | v0.38.0 |
| Ask to close it as a false positive, or to accept the risk | `propose_finding_status` | Files a request in your name. Another person decides it, never you. The finding does not change | all |
| Take my request back | `withdraw_request` | At once when the same application filed it. Otherwise you confirm it | v0.38.0 |
| Write down a pentest finding | `draft_pentest_finding` | Saves a draft. The client does not see it, and another member of the campaign confirms it | all |

**Not possible through an application in this version:** assigning a finding, changing a severity, and creating or changing
a remediation task. Do these in OpenCTEM. It never gets the value of a leaked secret.

### Whose right is missing

When something is refused, the answer says why, so that nobody asks an administrator for a right they already have:

| The answer says | What helps |
|---|---|
| You do not have the right | An administrator can give it to you |
| You have it, only this connection does not | Do it in OpenCTEM, or [connect again](12-connect-an-ai-assistant.md#connected-with-v0381-or-older) and allow more |
| Your organization does not let AI applications use it | An administrator decides that in the [policy](12-connect-an-ai-assistant.md#the-policy-fields) |
| No AI application may do it | Do it in OpenCTEM |

### When it asks you first

Three choices decide this. The strictest one counts.

1. **What cannot be switched off.** Reporting a fix, changing a status, scanning, deleting, sending data out
   and changing many things at once always ask. No tool scans, deletes, sends data out or changes many
   things at once; the rule already holds for tools that may come.
2. **Your organization.** Under **Organization settings > AI > When AI has to ask** an administrator
   chooses **Ask before what is hard to take back** (the default), **Ask before every change** or
   **Read only**, and can set one kind of work differently.
3. **You.** Under **Organization settings > You > My connected AI apps** you switch
   **Ask before each comment** on or off for each application. It also covers taking back a request.

An application you connected before v0.38.0 goes on asking before each comment until you switch that off
or connect it again and allow **Everyday work** or **Work for you**. You see these two only when the application
asks for them.

To confirm, open the link the application gives you, read the page and choose **Confirm** or **Refuse**.
You and the application together have five minutes from the moment it asked. If a finding changed in the
meantime, nothing is done and the page says what changed.

### Limits on changes

One application makes at most 100 changes an hour and 500 a day for you. The same comment
sent twice within ten minutes is stored once.

## What you allow when you connect

The application asks for access, and you see each part on the
[consent screen](12-connect-an-ai-assistant.md#what-each-line-of-the-consent-screen-means). There you also choose
[how much of it](12-connect-an-ai-assistant.md#how-much-it-may-do) the application gets.

| Access | What it covers | From |
|---|---|---|
| Findings, Assets, Compliance, Pentest, Scope check, Attack paths | Only that part. **Findings** does not cover vulnerability details, threats, knowledge or figures | all |
| **Tasks** | Remediation tasks | v0.38.0 |
| **Read for you** | Everything you may read yourself, without administration and secrets. It follows your role: if you gain or lose a right, so does the application | v0.38.0 |
| **Everyday work** | Comments, reported fixes, and your requests | v0.38.0 |
| **Work on findings** | Everyday work, and the [changes to findings](#change-something) this version offers | v0.38.2 |
| **Work for you** | The changes you may make yourself, without administration, approvals and secrets. It does not start your organization's own AI | v0.38.0 |

**Read for you is a choice.** When the application also asks for single parts, a tick stands before
**Read for you**. It is set at first. Take it away, and the application reads only the parts named under
it. Your answer is kept for the next time you connect the same application.

Existing connections keep exactly what you allowed. To let one do more,
[connect it again](12-connect-an-ai-assistant.md#connected-with-v0381-or-older).

## Details and evidence of findings

Without this, an application reads the title, the severity and the state of a finding. That is
too little to judge whether it is real.

An application reads the description, the place, the lines of code, the recorded requests, and the newest
20 comments and history entries only when all of this is true:

- an owner or administrator turned on **Allow details and evidence** in the
  [policy](12-connect-an-ai-assistant.md#details-and-evidence-of-findings). It is off by default;
- the application is a verified one, or, from v0.38.3, was signed in with a code from a terminal;
- you ticked **Allow details and evidence of findings** when you connected it, after it was turned on.

API keys never read details.

From v0.38.3, with details allowed, a leaked secret comes with its rule, file, line and the lines around it with the value
hidden, and whether it is still in the files or only in the history. Where the value cannot be hidden in the right place,
the lines stay out and the answer says why. Descriptions and comments of a leaked key or token come with possible values
hidden; those of a password stay inside OpenCTEM. An owner or administrator stops this under **Outside AI apps (MCP)**,
**Policy**.

Even then OpenCTEM leaves out:

- secrets, login data, e-mail addresses and telephone numbers;
- the names of people. They appear as `person 1`, `person 2`;
- comments marked for your organization only. The application reads back only those it wrote itself;
- everything for pentest, red team, bug bounty, incident and threat intelligence findings.

Host names stay readable, and no rule recognizes every secret. What was sent cannot be taken back.

One person reads at most 3,600 findings with details in an hour, over all applications. The operator can
change the number (`MCP_FINDING_DETAILS_PER_HOUR`).

An application without details can search and sort findings only by what it is sent. Asking it to filter by
file or description is refused, and the answer says who can allow it.

## Why a tool is missing

An application sees a short list of at most 19 tools. It finds the others with `find_tools`, by
describing the job in English or Vietnamese, and runs them with `read_with` or `change_with`. The rights are
those of the tool it runs. If your application says that something is not possible, ask it to look with
`find_tools`.

A tool is offered only when you may use it, you allowed it, and your organization has that part of
OpenCTEM turned on.

`about_connection` says which organization and person the connection works for and how many
assets it sees. `get_guide` reads the [built-in guides](12-connect-an-ai-assistant.md#skills) (from v0.37.0).
With `describe_agent` an AI agent says which kinds of work it can do. That alone gives it nothing, and
there is no tool yet with which it takes work.

## What is recorded

- Every call is in the audit log: the tool, the person, the application and the result. Texts are not.
- What an application changed shows in the history of the finding with both names, for example
  "Le Ha, via Claude".
- You get a notice when an application reported a fix or took back a request for you.

## Related

- [Connect an AI application](12-connect-an-ai-assistant.md)
- [Work with your own AI agent](work-with-your-ai-agent.md)
- [MCP server reference](../api/mcp.md)

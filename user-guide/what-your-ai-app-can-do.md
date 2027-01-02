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



1. TOC
{:toc}

## Find out

| You ask | Tools |
|---|---|
| Which findings are open, urgent, new, or on this server? How many are open for each severity? | `list_findings`, `finding_stats` |
| The same, through a view I saved on the Findings page | `list_saved_views`, `list_findings` |
| Tell me about this finding. Why is it a priority? What can I do with it? | `get_finding`, `explain_finding_priority`, `list_finding_transitions` |
| Is this finding real? (description, code, recorded requests) | `get_finding`, when [details are allowed](#details-and-evidence-of-findings) |
| Does this CVE touch us, and what do we upgrade to? | `get_vulnerability` |
| Which CVEs are most dangerous for us? | `list_active_cves`; `list_vulnerabilities` with every filter of the page |
| Which machines do we have? What runs on this one, and which team owns it? | `search_assets`, `list_assets`, `get_asset` |
| How could an attacker reach our important systems? | `get_exposure_chains` |
| What new threat concerns us? | `list_threats`, `get_threat` |
| Did we see this indicator? What is known about this threat group? | `list_indicators`, `list_threat_actors` |
| Which of our accounts appeared in a leak? (names and counts, never a password) | `list_leaked_accounts` |
| How do we do this here? | `search_knowledge`: the approved knowledge of your organization and your teams, never a restricted folder |
| How fast do we fix, and is it getting better? | `get_program_figures` |
| Where do we stand on compliance? | `compliance_posture` |
| What did our organization's own AI say about a finding? | `get_ai_answer`, `list_ai_questions` |

"Nothing found" means nothing that this connection can see. It does not prove that you are safe.

## Get through your day

| You ask | Tools |
|---|---|
| What needs me today? | `my_work` |
| What changed on my findings since last time? | `my_work` |
| Which remediation tasks are mine, and what is in this one? | `list_tasks`, `get_task` |
| Which fix solves the most findings? | `list_remediation_groups` |
| Was my request decided? | `get_status` |

## Work on a pentest

You see only campaigns you are a member of, also as an administrator.

| You ask | Tools |
|---|---|
| Show my campaigns, their rules and their findings | `list_campaigns`, `get_campaign`, `list_campaign_findings`, `get_pentest_finding` |
| How are the retests going? | `list_retests` |
| Help me write the report | `campaign_report_stats`, `list_finding_templates`, and four [prompts](../api/mcp.md#prompts) |
| May I test this target? | `check_scope` |

## Change something

An application never gets more than you may do yourself. It cannot decide what waits for another person, read a
password or change settings.

| You ask | Tool | What happens |
|---|---|---|
| Write a comment, and say what you concluded | `add_finding_comment` | Up to 50 findings in one call. The list of findings then shows them under **Checked by AI**; the status does not change. Saved at once, unless you or your organization [ask to be asked](#when-it-asks-you-first). A comment for the client of a pentest is saved at once only when the application names that audience; otherwise it is refused |
| Confirm that these findings are real | `update_findings` | Done at once, unless you are asked. It can update tickets and run your automations. At most 200 at a time |
| Start work on these findings | `update_findings` | The same. Whoever fixes findings can start those assigned to them |
| Give these findings to me, to nobody, or to the owner of the asset | `update_findings` | Done at once, unless you are asked. You need the right to assign findings |
| Change the severity | `request_severity` | A raise applies. Lowering waits for a second person, unless you may decide it alone |
| Check these findings again | `request_retest` | Starts the check that found them, at most 50 at a time. A clean check can close a finding as fixed. Ask later how it went |
| These findings are the same problem | `mark_duplicate` | Always asks you first, because it cannot be undone. You confirm the whole list once |
| Make remediation tasks | `save_tasks` | At most 20 tasks at a time. Nothing is sent to a tracker |
| Say that I fixed these findings | `report_fix` | Done at once, unless you are asked. It can start a check, update tickets and run your automations. The findings stay open until the fix is checked. At most 200 at a time; those that do not fit are named with the reason |
| Ask to close it as a false positive, or to accept the risk | `propose_finding_status` | The application has to read the evidence first. Where your organization lets one person decide, it is applied in your name. Otherwise it is a request that another person decides |
| Take my request back | `withdraw_request` | At once, unless you are asked |
| Undo what you changed | `undo_change` | Within 30 days. A finding somebody changed since stays as it is, and the answer says who changed it |
| Write down a pentest finding | `draft_pentest_finding` | Saves a draft. The client does not see it, and another member of the campaign confirms it |

**Not possible through an application:** running a scan, deciding a request of somebody else and deleting. It then says so
and links the page where you do it. It never gets the value of a leaked secret.

### Whose right is missing

When something is refused, the answer says why, so that nobody asks an administrator for a right they already have:

| The answer says | What helps |
|---|---|
| You do not have the right | An administrator can give it to you |
| You have it, only this connection does not | Do it in OpenCTEM, or [connect again](12-connect-an-ai-assistant.md#connected-with-v0381-or-older) and allow more |
| Your organization does not let AI applications use it | An administrator decides that in the [policy](12-connect-an-ai-assistant.md#the-policy-fields) |
| No AI application may do it | Do it in OpenCTEM |

### When it asks you first

A connected application makes changes at once, in your name. This includes applications you connected
before. It asks you first only when:

1. **Your organization asks.** Under **Settings > AI > When AI has to ask** an administrator chooses
   **Make changes at once** (the default), **Ask before every change** or **Read only**, and can set one kind of work to
   ask or never.
2. **You ask.** Tick **Ask me before each change** when you connect, or switch **Ask before each change** on for the
   application under **Settings > You > My connected AI apps**.
3. **It cannot be undone or would widen what is scanned.** These always ask. Marking duplicates is one.

Approving, secrets and administration are never possible through an application. Each change is written to the audit log
and the history with your name and the application's.



When you are asked, open the link the application gives you, read the page and choose **Confirm** or **Refuse**. Many
findings are listed with a tick box each: one press changes the ticked ones. The request waits 15 minutes for your answer, and
**Confirm** carries it out. If a finding changed in the meantime, nothing is done and the page
says what changed.

### Limits on changes

Your organization sets how much one application may change for you. The defaults are 1,000 fix reports and re-checks an
hour and 50,000 changes a day, with no hourly limit for work on findings. They count findings, not calls, and what you
confirm yourself does not count. When a limit is reached, you get a notice and the application says when to go on. The same comment
sent twice within ten minutes is stored once.

## What you allow when you connect

The application asks for access, and you see each part on the
[consent screen](12-connect-an-ai-assistant.md#what-each-line-of-the-consent-screen-means). There you also choose
[how much of it](12-connect-an-ai-assistant.md#how-much-it-may-do) the application gets.

| Access | What it covers |
|---|---|
| Findings, Assets, Compliance, Pentest, Scope check, Attack paths | Only that part. **Findings** does not cover vulnerability details, threats, knowledge or figures |
| **Tasks** | Remediation tasks |
| **Read for you** | Everything you may read yourself, without administration and secrets. It follows your role: if you gain or lose a right, so does the application |
| **Everyday work** | Comments, reported fixes, and your requests |
| **Work on findings** | Everyday work, and the [changes to findings](#change-something) this version offers |
| **Work for you** | The changes you may make yourself, without administration, approvals and secrets. It does not start your organization's own AI |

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
- the application is a verified one, or was signed in with a code from a terminal;
- you ticked **Allow details and evidence of findings** when you connected it, after it was turned on.

API keys never read details.

With details allowed, a leaked secret comes with its rule, file, line and the lines around it with the value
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
assets it sees. `get_guide` reads the [built-in guides](12-connect-an-ai-assistant.md#skills) .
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

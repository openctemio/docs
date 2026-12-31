---
title: Work with your own AI agent
parent: User guide
nav_order: 12.1
description: Three ways an AI agent of your own checks a weakness, with OpenCTEM, with OpenCTEM and Jira, and with Jira only. Who does what, and where a person decides.
---

# Work with your own AI agent
{: .no_toc }

An AI agent of your own can check whether a finding is real and bring its answer back. The agent
tests. A person decides.

This page is about an agent you run yourself and connect. The agents built into OpenCTEM are on
[AI agents](ai-agents.md).

1. TOC
{:toc}

## Which way fits you

| You have | Work starts from | The agent writes to | Who decides |
|---|---|---|---|
| [OpenCTEM, no Jira](#openctem-without-jira) | A finding | OpenCTEM | A person in OpenCTEM |
| [OpenCTEM and Jira](#openctem-with-jira) | A finding with a ticket | OpenCTEM only | A person in OpenCTEM. The ticket can follow |
| [Jira, no OpenCTEM](#jira-without-openctem) | A ticket | Jira | A person in Jira |

All three have the same six steps: **connect, pick the work, check the scope, test, send the result,
a person decides**.

## OpenCTEM without Jira

```mermaid
sequenceDiagram
    actor P as Person
    participant O as OpenCTEM
    participant A as AI agent

    Note over P,A: 1 Connect
    P->>O: Allow the agent, with your own account
    O->>A: Your rights, never more

    Note over P,A: 2 Pick the work
    P->>A: Pick a finding
    A->>O: Read the finding

    Note over P,A: 3 Check the scope
    A->>O: May I test this target?
    O-->>A: Allowed, passive only or refused
    Note over A: Refused or no answer:<br/>send nothing to the target

    Note over P,A: 4 Test
    Note over A: Test the target with its own tools

    Note over P,A: 5 Send the result
    alt Real, or not enough evidence
        A->>O: Comment
        Note over O: Saved at once unless you<br/>ask to confirm, status stays
    else Not real
        A->>O: False positive proposal
        O-->>A: Request filed, finding unchanged
    end

    Note over P,A: 6 A person decides
    P->>O: Read the comment and move the finding,<br/>or tell the agent to move it
    Note over P,O: Another person approves or rejects the proposal
```

1. **Connect.** Follow [Connect an AI assistant](12-connect-an-ai-assistant.md#connect-an-assistant).
   The agent acts as you and never gets a right you do not have. On the sign-in page you
   [choose how much it may do](12-connect-an-ai-assistant.md#how-much-it-may-do). **Read, comment and propose** is enough
   to send results. **Work on findings for you** also lets it confirm a finding or start work on it. When a choice is not
   offered, the agent did not ask for it or the organization's
   [policy](12-connect-an-ai-assistant.md#the-policy-fields) leaves it out.
   You must also be on the list of
   [who can use AI](12-connect-an-ai-assistant.md#before-the-first-connection-who-can-use-ai).
2. **Pick the work.** Give the agent one finding. It reads the title, severity, status, CVE and asset.
   It also reads the address to test (`target`), when it can be sent whole.
   `target_incomplete` says that parts of the address were left out, and the agent asks you for it.
   The description, the code and the recorded requests come only when an administrator and
   you [allowed details](what-your-ai-app-can-do.md#details-and-evidence-of-findings). Otherwise tell the
   agent what else it needs to know.
   For a finding in code, or a leaked secret,
   [let it read the source code](let-your-ai-app-read-code.md).
3. **Check the scope.** The agent asks with `check_scope` before it sends anything. It finds
   this tool with `find_tools`. The answer
   needs the right to see the scope. The Remediator and Remediation lead roles do not have it, so an agent
   connected by one of them gets no answer and does not test.

   | Answer | The agent |
   |---|---|
   | `allowed` | may test at the intensity it asked for |
   | `passive_only` | looks, and sends nothing active |
   | `refused`, or no answer | sends nothing to the target |

4. **Test.** The agent uses its own tools, where it runs.
5. **Send the result.** Real, or not enough evidence: a comment. Not real: a proposal to mark the
   finding as a false positive, with the reason. A proposal is refused for a pentest finding, and
   while another request on the finding waits. The agent can still comment.
6. **A person decides.** You read the comment and decide about the finding. When it is real, you can also tell the agent
   to confirm it or to start work on it: the status changes at once. When you or your organization ask to be asked (and
   always in v0.38.3 and older), the agent gives you a link and the status changes when you choose **Confirm** on that page. A proposal is decided by another person, not by you and not by the agent.

**Does a change wait for you?** From v0.38.4 it does not, unless you or your organization chose to be asked. Then you
open a link and confirm the exact change, and the agent sends it again. See
[When it asks you first](what-your-ai-app-can-do.md#when-it-asks-you-first).

{: .warning }
OpenCTEM does not run step 4 and cannot stop your agent there. It answers the scope question, and
the agent must obey the answer. Use an agent you trust to do that.

## OpenCTEM with Jira

OpenCTEM keeps the finding and the decision. Jira keeps the work of the people who fix it.

```mermaid
sequenceDiagram
    actor P as Person
    participant A as AI agent
    participant O as OpenCTEM
    participant J as Jira

    Note over P,J: 1 Connect
    P->>O: Allow the agent, with your own account
    Note over O,J: An administrator connects Jira once

    Note over P,J: 2 Pick the work
    O->>J: Create a ticket for the finding
    P->>A: Pick the finding of that ticket
    A->>O: Read the finding

    Note over P,J: 3 Check the scope
    A->>O: May I test this target?
    O-->>A: Allowed, passive only or refused

    Note over P,J: 4 Test
    Note over A: Test the target, only when allowed

    Note over P,J: 5 Send the result
    A->>O: Comment, or false positive proposal
    Note over A,J: The agent does not write to the ticket

    Note over P,J: 6 A person decides
    P->>O: Read the comment, or another person decides the proposal
    O->>J: The ticket follows the finding, when turned on

    Note over P,J: After the fix
    J->>O: Ticket done: the fix is claimed
    O->>O: Retest or scan checks the fix
```

- **One place for the result.** The agent writes to OpenCTEM only. If it also wrote to the ticket,
  the two could disagree.
- **A comment stays in OpenCTEM.** It is not copied to the ticket.
- **The ticket follows** when **Finding moves, ticket follows** is on for the connection (from
  v0.36.1, off by default). For a false positive, Jira has no standard status: name yours in a
  published [field mapping](connect-jira.md#3-map-fields-optional).
- **A ticket never closes a finding.** Done in Jira claims a fix. A retest, a scan or a reviewer
  confirms it. Turn on **Changes from Jira** for this direction.

Set it up in [Connect Jira](connect-jira.md). How the two stay in step:
[Ticket two-way sync](../how-it-works/remediation/ticket-sync.md).

## Jira without OpenCTEM

Here the ticket carries everything. Your agent needs its own connection to Jira; OpenCTEM plays no
part.

```mermaid
sequenceDiagram
    actor P as Person
    participant J as Jira
    participant A as AI agent

    Note over P,A: 1 Connect
    P->>J: Allow the agent to work in one Jira space

    Note over P,A: 2 Pick the work
    P->>J: Write the target and the scope in the ticket
    P->>A: Give it the ticket
    A->>J: Read the ticket

    Note over P,A: 3 Check the scope
    A->>A: Is the target in the scope a person approved?
    Note over A: Missing or unclear:<br/>ask, and send nothing to the target

    Note over P,A: 4 Test
    Note over A: Test the target with its own tools

    Note over P,A: 5 Send the result
    A->>J: Comment: real, not real or not enough evidence

    Note over P,A: 6 A person decides
    P->>J: Read the comment and move the ticket
```

- **The scope is what a person wrote.** Put the systems, the allowed tests and the time window in the
  ticket or its Epic. Nothing answers the scope question for the agent, so it asks when one is missing.
- **Limit who can edit it.** Text in a ticket can be written by many people. Let the agent take the
  scope only from the place your security team controls.
- **Limit the agent's rights in Jira.** Reading and commenting are enough. Leave the security
  verdicts, such as closing a finding, to people.

[Run CTEM in Jira](../jira/index.md) describes a Jira space built for this work. When you add
OpenCTEM later, the space stays and the steps above become [OpenCTEM with Jira](#openctem-with-jira).

## What changes between the three

| | OpenCTEM | OpenCTEM and Jira | Jira only |
|---|---|---|---|
| Scope answer | From your scope entries | From your scope entries | From the text of the ticket |
| Comment | Saved at once, unless you ask to confirm it | The same | Written at once, unless your agent asks first |
| Not real | Another person decides | Another person decides | A person moves the ticket |
| Fix checked by | Retest, scan or reviewer | Retest, scan or reviewer | The people and rules of your Jira space |
| Record of the agent's calls | OpenCTEM audit log | OpenCTEM audit log | The ticket history and your agent |

## Related

- [Connect an AI assistant (MCP)](12-connect-an-ai-assistant.md)
- [What your AI app can do](what-your-ai-app-can-do.md)
- [Let your AI application read the source code](let-your-ai-app-read-code.md)
- [MCP server reference](../api/mcp.md)
- [AI in OpenCTEM](../overview/ai.md)

---
title: AI check of many findings
parent: User guide
nav_order: 10.55
description: Give many findings to AI, judge a trial of 50, and decide the rest in groups.
---

# AI check of many findings
{: .no_toc }

You can let AI look at many findings and prepare the decisions. AI closes nothing:
people decide. It is for a large import, where asking one finding at a time takes too long.

1. TOC
{:toc}

## Who can do it

| Task | Permissions |
|---|---|
| Read a check | `findings:read` and `ai_triage:read` |
| Start, judge, pause, continue, stop | `findings:write`, `findings:bulk_update` and `ai_triage:trigger` |
| Decide a group | the two read permissions and `findings:bulk_update`; dismissing also needs `findings:write`, confirming `findings:status` |
| Take over a check | an administrator with the permissions to start one |
| Export the answers | the read permissions and `findings:export` |

AI triage must be turned on and have a connection
([Settings > AI > AI settings](10-settings-and-integrations.md#ai)). Without it,
**Give to AI** is not shown.

## Start a check

1. Filter the findings list, or select findings, and choose **Give to AI** (up to 20,000).
2. Read the estimate before anything is sent: how many findings and questions, what is left out and
   why, the tokens and time, whether the month's budget is enough, and what the connection gets.
3. Choose when it works, **Day and night** or **Only at night**, and start the trial: 50 findings, spread over tools and severities. You judge each one before you see
   the AI's answer.
4. After the trial, compare your answers with the AI's, kind by kind. The rest starts only when you
   say so.

Checks are listed on the [AI work](ai-suggestions-and-approval.md#the-ai-work-page) page, tab
**Large checks**. One check of an organization runs at a time.

## Answers

Each answer is **Real**, **Likely false positive** or **Cannot tell**, with quotes from what was
sent. **Likely false positive** needs evidence, such as a request and response or lines of code. For
a web or network finding this needs
[what the scanner recorded](ai-data-masking.md#what-the-scanner-recorded). A finding about a
hard-coded password, key or token whose value is hidden goes to a person.

## Decide

- Answers come in groups. A person decides a group, or up to 500 findings of it, with one reason,
  under the organization's approval rules.
- Critical, high and known exploited findings are dismissed one by one.
- After the first 500 findings of the rest, the check stops once so that you can look before it goes
  on.
- Every answer, and every decision that rests on one, is marked as AI and names the model.

## When it stops

A check says why it stands still: the budget is used up, its own token limit is reached, the model
does not answer or the connection refuses, the AI settings changed, its person lost access, or
nobody who may run it has opened it for 3 days. Where the problem can pass by itself (budget, model
or connection) it goes on by itself. Otherwise a person continues it, or an administrator takes it
over. If personal e-mail is on, the person gets an e-mail with counts and a link.

The monthly tokens of an organization are set by the
[platform administrator](../console/organizations-and-users.md#organizations). From v0.38.4 that number does not apply to an
organization on its own AI key, which can set its own monthly stop under **Settings > AI > AI settings**, tab **Limits and data**.

## Related

- [AI suggestions and approval](ai-suggestions-and-approval.md)
- [AI data masking](ai-data-masking.md)

---
title: Ask about your data and the product
parent: User guide
nav_order: 12.5
---

# Ask about your data and the product

**Ask** answers questions in the console: about your organization's findings,
assets, scans, sensors, scope and campaigns, and about how to use OpenCTEM.
Answers link to the records and pages they come from. It is off until an owner
or administrator turns it on.

It reads only what you can open yourself, and it changes nothing.

## Ask a question

1. Choose the round **Ask** button in the lower right corner, or press `Ctrl+J`
   (`Cmd+J` on a Mac). A window opens above the page.
2. Pick a suggested question or type your own, in any language, and press
   Enter. Shift+Enter starts a new line.
3. While it works you see what it reads. Choose **Stop** to end it.

On a finding, asset, campaign, vulnerability, scan or sensor you can say "this":
the assistant knows which record is open. On the Findings page it uses the
filters you set, but not text you typed in the search box. The line above the
box says what it uses; choose its **x** to ask without it.

A finding also has **Ask about this** in its **More actions** menu, on its page
and in the panel that opens from the list.

## Work beside it

The page behind the window stays usable, and the window stays open when you go to
another page. It keeps the record you opened it on; **Use this page** changes to
the one you are on now. **Larger** makes the window wider. On a phone it opens as
a sheet from below.

Close it with **Close** or `Esc`. Your conversation and the text you were typing
are kept, and an answer goes on: a dot on the button shows when it is there. Only
**Stop** ends an answer.

## Check the answer

An answer is written by an AI model and is always marked **AI answer**. When it
is about findings it lists at most five, each with its severity, asset and due
date from your data; the AI writes only the reason. Open them, or open the whole
list with the link below them, before you act on the answer.

- **Looked at 20 of 30 findings**: more matched than it read. Ask a narrower
  question, or open the list.
- **Some numbers could not be checked**: a number in the answer was not found
  in what it read. Look it up before you use it.
- **Informational findings and compliance checks may be left out**: it counts
  findings as the Findings page does. Ask for them to include them.
- **Steps** shows what it read and with which result.

## When there is no answer

| It says | What to do |
|---|---|
| You cannot open this | The question needs a permission your role lacks. It is named: ask an owner or administrator for it. |
| You have reached your question limit | Ask again at the time shown. |
| The AI budget is used up | It starts again on the date shown. |
| The AI service did not answer | Ask again. This question does not count against your limit. |
| The connection was lost | Your question is still there: ask it again. |

A question without an answer stays in this browser tab after a reload, until you
ask it again, start a new conversation or sign out.

## Earlier conversations

Open **Conversations** in the window to return to an earlier one, delete one, or
delete all of them. They are private to you: administrators cannot read them.
Your organization decides how long they are kept (30 days by default, counted
from the last message). Leaving the organization deletes them.

When you open an earlier conversation, your access is checked again. An answer
that used a record you can no longer open is hidden.

When you go on with a conversation, earlier answers are sent to the AI with your
question. Answers written from more sensitive data than is allowed now are not
sent. You can still read them.

## Turn it on

Owners and administrators open **Organization settings > AI > AI settings >
Assistant**. AI must be on for the organization first (see
[AI](10-settings-and-integrations.md#ai)).

| Setting | Default | What it does |
|---|---|---|
| **Members can ask** | off | Shows the **Ask** button to every member. |
| **Most sensitive data sent** | Internal | *Public*: product help and the vulnerability catalog only. *Internal*: also findings, assets, scans and sensors. *Restricted*: also campaign write-ups. It can be chosen for your own AI provider, or for the platform's AI when it is marked as internal, and [ends when that connection changes](ai-use-cases.md#settings-per-use-case). |
| **Questions an hour**, **Questions a day** | 30, 200 | For each person. 0 is unlimited. |
| **Keep conversations (days)** | 30 | 1 to 365. |
| **Keep the masked text sent to the AI provider** | off | Stores what was sent with each answer. |

The button shows only when the assistant is switched on and an AI provider is set
up. Until then nobody sees it, owners and administrators included: set it up on
this page. Under **Members can ask** it says when the assistant is off.

Turning it on, or allowing more (every higher level of data too), asks you to confirm it is you and tells every
owner and administrator.

## What is sent to the AI provider

The question, and what the assistant reads to answer it, go to the AI provider
your organization chose, and nowhere else. Names, hosts, addresses and e-mail
addresses are replaced first, as set in [data masking](ai-data-masking.md); a
name you type yourself is sent as typed if nothing recognizes it. A secret you
paste into a question is masked before it is sent or stored. Detected secrets are
never sent; evidence and code only when restricted data is allowed. Campaigns whose lead turned AI off, or above your
organization's TLP limit, are left out.

Questions about the product are answered from the documentation built into
OpenCTEM, so they work without internet access; the links to this site then do
not open.

Each question and each read is recorded in the audit log, without the text of
the question or the answer. The tokens count toward your organization's monthly
AI limit.

## Related

- [AI use cases](ai-use-cases.md)
- [Data masking](ai-data-masking.md)
- [Connect an AI assistant](12-connect-an-ai-assistant.md): use your own AI
  application with OpenCTEM instead

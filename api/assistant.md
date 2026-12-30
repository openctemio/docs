---
title: Assistant API
parent: API
nav_order: 10
---

# Assistant API

From v0.36.1 the assistant answers a question from the data the asking person can read, or from the
product documentation. It reads with that person's current access and changes nothing. From v0.37.0 the
console has it too: see [Ask about your data and the product](../user-guide/ask.md).

## Turn it on

The assistant is off by default. An owner or administrator turns it on with
`PUT /api/v1/organization/settings/ai/assistant`, or from v0.37.0 in the console
([settings of Ask](../user-guide/ask.md#turn-it-on)). It uses the organization's AI provider, masking
rules and monthly AI budget. The same request sets:

- the most sensitive data sent, **Internal** by default. **Restricted** can be chosen only for the
  organization's own provider or a platform model marked as internal (otherwise `400 AI_RESTRICTED_NEEDS_OWN_PROVIDER`), and
  only until that connection changes;
- how long a conversation is kept after its last message: 30 days by default, 1 to 365;
- the questions one person may ask: 30 an hour and 200 a day by default (0 means no limit).

A question is at most 4,000 characters.

## Ask

| Method and path | Purpose |
|---|---|
| `GET /api/v1/assistant/status` | whether the assistant can be asked |
| `POST /api/v1/assistant/conversations` | start a conversation |
| `POST /api/v1/assistant/conversations/{id}/messages` | ask; the answer is a stream of server-sent events with links to the records used |
| `POST /api/v1/assistant/conversations/{id}/cancel` | stop the answer |
| `GET /api/v1/assistant/conversations` and `.../{id}` | list and reopen your conversations |
| `DELETE /api/v1/assistant/conversations` and `.../{id}` | delete them |

- From v0.38.2 an earlier answer is sent back to the AI model only while the data it was written from may still be sent.
  `not_sent_up_to`, in the conversation and in the `answer` event, is the id of the last message that is left out.
- An answer whose records you can no longer open is hidden when you reopen the conversation.
- Counts and lists follow the default of the Findings page, and the answer says when some were left
  out or when it covers only part of the data.
- A secret pasted into a question is masked before it is sent or stored.
- From v0.37.0 an answer can list up to five of the findings it read, with severity, asset and due date taken from the
  record, and says how much was read ("20 of 30"). When a permission is missing, the answer names it. Each way a question
  can fail has its own code and says whether the question counted; a failure of the AI provider does not count.
- A reverse proxy in front of the console must not buffer responses of type `text/event-stream`.
  The bundled gateway does not.

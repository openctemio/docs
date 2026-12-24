---
title: Assistant API
parent: API
nav_order: 10
---

# Assistant API

From v0.36.0 the assistant answers a question from the data the asking person can read, or from the
product documentation. It is used through the API; the console has no screen for it yet. It reads
with that person's current access and changes nothing.

## Turn it on

The assistant is off by default. An owner or administrator turns it on with
`PUT /api/v1/organization/settings/ai/assistant`. It uses the organization's AI provider, masking
rules and monthly AI budget.

## Ask

| Method and path | Purpose |
|---|---|
| `GET /api/v1/assistant/status` | whether the assistant can be asked |
| `POST /api/v1/assistant/conversations` | start a conversation |
| `POST /api/v1/assistant/conversations/{id}/messages` | ask; the answer is a stream of server-sent events with links to the records used |
| `POST /api/v1/assistant/conversations/{id}/cancel` | stop the answer |
| `GET /api/v1/assistant/conversations` and `.../{id}` | list and reopen your conversations |
| `DELETE /api/v1/assistant/conversations` and `.../{id}` | delete them |

- An answer whose records you can no longer open is hidden when you reopen the conversation.
- Counts and lists follow the default of the Findings page, and the answer says when some were left
  out or when it covers only part of the data.
- A secret pasted into a question is masked before it is sent or stored.
- A reverse proxy in front of the console must not buffer responses of type `text/event-stream`.
  The bundled gateway does not.

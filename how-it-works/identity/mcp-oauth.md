---
title: MCP server and OAuth
parent: Identity and access flows
grand_parent: How it works
nav_order: 12
description: How an AI assistant connects to the MCP server with OAuth 2.1, what the person approves, and how each tool call is checked.
---

# MCP server and OAuth
{: .no_toc }

An AI assistant connects to the OpenCTEM MCP server on behalf of a person.
The assistant discovers the platform's authorization server, sends the
person to a consent page, and gets short-lived tokens limited to what the
organization allows and the person holds. Every tool call is checked again.

1. TOC
{:toc}

## The flow

```mermaid
sequenceDiagram
    autonumber
    actor U as Person
    participant AI as AI assistant
    box Platform
    participant M as MCP endpoint
    participant AS as Authorization server
    participant C as Console consent page
    end
    AI->>M: call without a token
    M-->>AI: 401 with the resource metadata address
    AI->>AS: read metadata, PKCE S256 only
    AI->>AS: authorize, resource is this MCP server
    AS-->>C: consent request, 10 minutes
    U->>C: review the application, choose how much it may do
    U->>C: approve, confirm identity when asked
    C->>AS: grant equals the choice, organization policy and the person's permissions
    AS-->>AI: one-time code, 60 seconds
    AI->>AS: code and PKCE verifier
    AS-->>AI: access token 10 minutes, refresh token
    AI->>M: tools call with the access token
    M->>M: token, resource, membership, policy, permissions
    M-->>AI: result, marked as untrusted data
```

1. The assistant is identified by a client metadata address, a client the
   organization registered, or, only when the installation enables it, by
   dynamic registration.
2. The consent page shows who asks, what each scope allows, and which scopes
   the organization or the person's role does not allow. When the application
   asks for more than reading, the person chooses how much of it the
   application gets, down to reading only. An application nobody vouches for
   starts at reading only.
3. The grant is what all of these allow: the person's choice, the organization's policy under
   **Settings > AI > Outside AI apps (MCP)**, and the person's own permissions.
   Approving asks for a fresh proof of identity when the organization requires
   it, and always for a sign-in by code from a person who reads all data.
   Only a person on the list of who can use AI can approve; for others the page names whom to ask.
   With proof-of-possession, connecting the same application again ends its earlier connection.
4. Access tokens last 10 minutes. Refresh tokens rotate on every use; a
   reused refresh token revokes the grant. A grant lasts at most 90 days.
5. Each tool call checks the token, that it was issued for this server, the
   person's membership, that they may use AI, the policy and the permission the tool needs. Reads
   stay inside what the person may read at that moment.
6. A change is made at once; it waits for a confirmation in
   the console only when the organization or the person asked for that. What cannot be
   undone, such as marking duplicates, always waits. Changes made at once can be
   taken back within 30 days. A proposed finding status is applied only where the person may
   decide it alone; otherwise it becomes an approval request. A pentest finding is saved as
   a draft that another person confirms. By default the organization's policy
   lets members grant the write scopes too; an administrator can untick them, and
   under **When AI has to ask** make every change wait or turn changes off.

API keys also work on the MCP server, when the organization allows it, for
read tools only.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| The organization has not approved the application | "Your organization has not approved this application" | Ask an administrator. |
| AI assistants are off | "AI assistants are turned off" | An administrator turns them on. |
| You have the right, the connection does not | The answer says that only this connection does not carry it | Do it in the console, or connect again and allow more. |
| You do not have the right yourself | The answer says that an administrator can give it | Ask an administrator. Connecting again changes nothing. |
| The organization does not let AI applications use the right | The answer says so | An administrator changes the policy, or do it in the console. |
| A code or refresh token is reused | The connection is revoked | Connect again. |
| Your organization requires two-factor and you have not set it up | The connection stops, and a new one is refused | Set up two-factor, then connect again. |
| You were suspended or removed from the organization | The connection is revoked | If your access is restored, connect again. |
| API keys are not allowed on MCP | 403 | Use an OAuth connection. |
| You are not on the list of who can use AI | `403 AI_ACCESS_REQUIRED`; the connection stays | An owner or administrator adds you under **Settings > AI > Who can use AI**. No new sign-in is needed. |

## Security

- **Tokens.** Opaque, stored as keyed hashes, bound to this server. Optional
  proof-of-possession (DPoP) can be required by the organization.
- **Least privilege.** Never more than the person holds now; never
  administrator.
- **Organization isolation.** The organization comes from the grant, never
  from tool arguments.
- **Revocation.** People revoke under **My connected AI apps**,
  administrators per organization, platform administrators per application.
  A password change or sign-out everywhere revokes every grant. So does a change of the person's two-factor, and the time of the change is
  checked on every request.
- **Two-factor.** A member whom the organization's two-factor rule
  covers and who has no second factor cannot connect or renew an application.
- **Audit.** Authorizations, tokens, tool calls and revocations are audited.

## Related

- [MCP](../../api/mcp.md)
- [AI assistants and data](../../identity/access/ai-assistants-and-data.md)
- [API key flow](api-keys.md)

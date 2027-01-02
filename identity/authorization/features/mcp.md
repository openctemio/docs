---
title: "MCP and AI clients permissions"
parent: "Authorization reference"
grand_parent: "Identity and access"
nav_order: 30
---

<!-- Generated from the OpenCTEM source by `go run ./cmd/gen-authz-docs` in server/. Do not edit by hand. -->

# MCP and AI clients: permissions

The MCP endpoint for AI clients, its OAuth authorization server, connections and organization policy.

- **Modules:** `ai_triage` (the routes answer `403 MODULE_NOT_ENABLED` when the module is off)
- **Permissions:** `ai:connections:manage`, `ai:settings:limit`, `ai:settings:read`, `ai:work:assign`, `ai:work:assign_own`, `findings:assign`, `findings:fix_apply`, `findings:read`, `findings:severity`, `findings:status`, `settings:read`, `settings:write`

## Who can do it

Built-in roles and role templates whose permissions pass each route. Owner and administrator are included where the route allows them.

| Permission | Roles |
|---|---|
| `ai:connections:manage` | Owner, Administrator |
| `ai:settings:limit` | Owner, Administrator |
| `ai:settings:read` | Owner, Administrator |
| `ai:work:assign` | Owner, Administrator, Member, Security analyst, Security lead, Application security engineer |
| `ai:work:assign_own` | Owner, Administrator, Member, Security analyst, Security lead, Application security engineer |
| `findings:assign` | Owner, Administrator, Member, Remediation lead, Security analyst, Security lead, Application security engineer, Bug-bounty triager, Remediation lead |
| `findings:fix_apply` | Owner, Administrator, Member, Remediator, Remediation lead, Remediation owner, Remediation lead |
| `findings:read` | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Bug hunter, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, CI integrator, Remediation owner, Remediation lead |
| `findings:severity` | Owner, Administrator, Member, Security analyst, Security lead, Application security engineer, Tester, Bug-bounty triager, Threat intelligence analyst, Validation lead |
| `findings:status` | Owner, Administrator, Member, Security analyst, Security lead, Application security engineer, Bug hunter, Bug-bounty triager, Remediation owner, Remediation lead |
| `settings:read` | Owner, Administrator, Member, Viewer, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| `settings:write` | Owner, Administrator |

## Routes

| Method | Path | Requires | Data scope | Step-up | Roles that pass |
|---|---|---|---|---|---|
| GET | `/.well-known/oauth-authorization-server` | no permission: public OAuth authorization server metadata of the MCP endpoint (RFC 8414): static, no tenant data | system: public MCP authorization server metadata (RFC 8414), no tenant data |  | see Requires |
| GET | `/.well-known/oauth-protected-resource` | no permission: public OAuth Protected Resource Metadata of the MCP endpoint (RFC 9728): static, no tenant data | system: public MCP resource metadata (RFC 9728), no tenant data |  | see Requires |
| GET | `/.well-known/oauth-protected-resource/api/v1/mcp` | no permission: public OAuth Protected Resource Metadata of the MCP endpoint (RFC 9728): static, no tenant data | system: public MCP resource metadata (RFC 9728), no tenant data |  | see Requires |
| GET | `/.well-known/oauth-protected-resource/api/v1/mcp/o/{key}` | no permission: public OAuth Protected Resource Metadata of the MCP endpoint (RFC 9728): static, no tenant data | system: public MCP resource metadata (RFC 9728), no tenant data |  | see Requires |
| POST | `/api/v1/agent-work` | `ai:work:assign`, `ai:work:assign_own`, `findings:read` | scoped: gives findings to the caller's own AI agent: a finding out of the caller's data scope answers NOT_FOUND |  | Owner, Administrator, Member, Security analyst, Security lead, Application security engineer |
| POST | `/api/v1/ai-work/runs/{id}/undo` | one of `findings:assign`, `findings:fix_apply`, `findings:severity`, `findings:status` | scoped: only changes the caller's own AI application made in the caller's organization (else 404); every finding is read again with the caller's rights and data scope before it is changed (out of scope answers not_found); tenant-pinned |  | Owner, Administrator, Member, Remediator, Remediation lead, Security analyst, Security lead, Application security engineer, Tester, Bug hunter, Bug-bounty triager, Threat intelligence analyst, Validation lead, Remediation owner, Remediation lead |
| GET | `/api/v1/findings/{id}/agent-work` | `findings:read` | scoped: route guard on /findings/{id}/**, lists and bulk paths scoped |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Bug hunter, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, CI integrator, Remediation owner, Remediation lead |
| POST | `/api/v1/mcp` | no permission: MCP oct_ API-key auth | scoped: each tool runs as the key's user (API keys never get full data) |  | see Requires |
| GET | `/api/v1/mcp-access/acts` | `ai:settings:read` | scoped: each tool runs as the key's user (API keys never get full data) |  | Owner, Administrator |
| PUT | `/api/v1/mcp-access/acts` | `settings:write` + team role admin | scoped: each tool runs as the key's user (API keys never get full data) |  | Owner, Administrator |
| GET | `/api/v1/mcp-access/clients` | `ai:settings:read` | scoped: each tool runs as the key's user (API keys never get full data) |  | Owner, Administrator |
| POST | `/api/v1/mcp-access/clients` | `settings:write` + team role admin | scoped: each tool runs as the key's user (API keys never get full data) |  | Owner, Administrator |
| DELETE | `/api/v1/mcp-access/clients/{id}` | `settings:write` + team role admin | scoped: each tool runs as the key's user (API keys never get full data) |  | Owner, Administrator |
| GET | `/api/v1/mcp-access/confirmations/{id}` | no permission: self: the connection's own user approves or denies a write action in their browser session (the handler checks the owner); API keys refused | scoped: each tool runs as the key's user (API keys never get full data) |  | see Requires |
| POST | `/api/v1/mcp-access/confirmations/{id}/approve` | no permission: self: the connection's own user approves or denies a write action in their browser session (the handler checks the owner); API keys refused | scoped: each tool runs as the key's user (API keys never get full data) |  | see Requires |
| POST | `/api/v1/mcp-access/confirmations/{id}/deny` | no permission: self: the connection's own user approves or denies a write action in their browser session (the handler checks the owner); API keys refused | scoped: each tool runs as the key's user (API keys never get full data) |  | see Requires |
| GET | `/api/v1/mcp-access/confirmations/{id}/records` | no permission: self: the connection's own user approves or denies a write action in their browser session (the handler checks the owner); API keys refused | scoped: each tool runs as the key's user (API keys never get full data) |  | see Requires |
| GET | `/api/v1/mcp-access/connections` | `ai:connections:manage` | scoped: each tool runs as the key's user (API keys never get full data) |  | Owner, Administrator |
| DELETE | `/api/v1/mcp-access/connections/{id}` | `ai:connections:manage` | scoped: each tool runs as the key's user (API keys never get full data) |  | Owner, Administrator |
| POST | `/api/v1/mcp-access/connections/{id}/scoped` | `ai:connections:manage` | scoped: each tool runs as the key's user (API keys never get full data) |  | Owner, Administrator |
| POST | `/api/v1/mcp-access/connections/{id}/without-details` | `ai:connections:manage` | scoped: each tool runs as the key's user (API keys never get full data) |  | Owner, Administrator |
| GET | `/api/v1/mcp-access/my-agents` | no permission: self: a browser-session user lists only the applications they connected and chooses which work each may be given (person and organization bound in SQL); it grants no permission; API keys and MCP tokens refused | separate: the caller's own connected AI agents (docs/specs/agent-work.md) |  | see Requires |
| PUT | `/api/v1/mcp-access/my-agents/{client_ref}/kinds` | no permission: self: a browser-session user lists only the applications they connected and chooses which work each may be given (person and organization bound in SQL); it grants no permission; API keys and MCP tokens refused | separate: the caller's own connected AI agents (docs/specs/agent-work.md) |  | see Requires |
| GET | `/api/v1/mcp-access/my-connections` | no permission: self: a browser-session user lists, changes and ends only their own MCP connections (the handler filters by the caller); API keys refused | scoped: each tool runs as the key's user (API keys never get full data) |  | see Requires |
| DELETE | `/api/v1/mcp-access/my-connections/{id}` | no permission: self: a browser-session user lists, changes and ends only their own MCP connections (the handler filters by the caller); API keys refused | scoped: each tool runs as the key's user (API keys never get full data) |  | see Requires |
| DELETE | `/api/v1/mcp-access/my-connections/{id}/ask-first` | no permission: self: a browser-session user lists, changes and ends only their own MCP connections (the handler filters by the caller); API keys refused | scoped: each tool runs as the key's user (API keys never get full data) |  | see Requires |
| POST | `/api/v1/mcp-access/my-connections/{id}/ask-first` | no permission: self: a browser-session user lists, changes and ends only their own MCP connections (the handler filters by the caller); API keys refused | scoped: each tool runs as the key's user (API keys never get full data) |  | see Requires |
| POST | `/api/v1/mcp-access/my-connections/{id}/person-reach` | no permission: self: a browser-session user lists, changes and ends only their own MCP connections (the handler filters by the caller); API keys refused | scoped: each tool runs as the key's user (API keys never get full data) |  | see Requires |
| POST | `/api/v1/mcp-access/my-connections/{id}/scoped` | no permission: self: a browser-session user lists, changes and ends only their own MCP connections (the handler filters by the caller); API keys refused | scoped: each tool runs as the key's user (API keys never get full data) |  | see Requires |
| POST | `/api/v1/mcp-access/my-connections/{id}/without-details` | no permission: self: a browser-session user lists, changes and ends only their own MCP connections (the handler filters by the caller); API keys refused | scoped: each tool runs as the key's user (API keys never get full data) |  | see Requires |
| GET | `/api/v1/mcp-access/my-reach` | no permission: self: how many assets a connection of the caller would read, and whether their own role may allow all organization data; no other person, no organization total; API keys refused | scoped: each tool runs as the key's user (API keys never get full data) |  | see Requires |
| GET | `/api/v1/mcp-access/requests` | `settings:read` + team role admin | scoped: each tool runs as the key's user (API keys never get full data) |  | Owner, Administrator |
| POST | `/api/v1/mcp-access/requests/{id}/approve` | `settings:write` + team role admin | scoped: each tool runs as the key's user (API keys never get full data) |  | Owner, Administrator |
| POST | `/api/v1/mcp-access/requests/{id}/deny` | `settings:write` + team role admin | scoped: each tool runs as the key's user (API keys never get full data) |  | Owner, Administrator |
| GET | `/api/v1/mcp-access/settings` | `ai:settings:read` | scoped: each tool runs as the key's user (API keys never get full data) |  | Owner, Administrator |
| PUT | `/api/v1/mcp-access/settings` | `settings:write` + team role admin | scoped: each tool runs as the key's user (API keys never get full data) |  | Owner, Administrator |
| DELETE | `/api/v1/mcp-access/settings/finding-details` | `ai:settings:limit` | scoped: each tool runs as the key's user (API keys never get full data) |  | Owner, Administrator |
| POST | `/api/v1/mcp-access/settings/finding-details` | `settings:write` + team role admin | scoped: each tool runs as the key's user (API keys never get full data) | yes | Owner, Administrator |
| GET | `/api/v1/mcp-access/skills` | no permission: auth-only static file: the skills for AI applications built into the server, the same for every organization, no tenant data; API keys refused | scoped: each tool runs as the key's user (API keys never get full data) |  | see Requires |
| GET | `/api/v1/mcp-access/status` | no permission: auth-only self read: which ways to connect an AI application work in the caller's own organization (at all, API keys, a typed code, DPoP), on or off, nothing else of the policy; API keys refused | scoped: each tool runs as the key's user (API keys never get full data) |  | see Requires |
| POST | `/api/v1/mcp-access/work-items/{id}/cancel` | `findings:read` | separate: stops a piece of work: for its giver or an administrator of the organization (404 otherwise) |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Bug hunter, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, CI integrator, Remediation owner, Remediation lead |
| POST | `/api/v1/mcp/o/{key}` | no permission: MCP oct_ API-key auth | scoped: each tool runs as the key's user (API keys never get full data) |  | see Requires |
| POST | `/api/v1/oauth/device` | no permission: self-scoped: the signed-in session answers its own MCP consent request in its current organization; the grant never exceeds what the user holds, API keys refused (APIKeyRouteDenied) | separate: the caller enters a terminal's user code: claims that request for themselves, no tenant data |  | see Requires |
| GET | `/api/v1/oauth/requests/{id}` | no permission: self-scoped: the signed-in session answers its own MCP consent request in its current organization; the grant never exceeds what the user holds, API keys refused (APIKeyRouteDenied) | separate: the caller's own MCP consent request: client and scope names, no tenant data |  | see Requires |
| POST | `/api/v1/oauth/requests/{id}/access-request` | no permission: self-scoped: the signed-in session answers its own MCP consent request in its current organization; the grant never exceeds what the user holds, API keys refused (APIKeyRouteDenied) | separate: the caller's own blocked MCP consent: asks administrators to approve its publisher |  | see Requires |
| POST | `/api/v1/oauth/requests/{id}/allow-publisher` | `settings:write` + team role admin | config: organization MCP policy: approves the publisher of the caller's consent request |  | Owner, Administrator |
| POST | `/api/v1/oauth/requests/{id}/approve` | no permission: self-scoped: the signed-in session answers its own MCP consent request in its current organization; the grant never exceeds what the user holds, API keys refused (APIKeyRouteDenied) | separate: the caller's own MCP consent decision |  | see Requires |
| POST | `/api/v1/oauth/requests/{id}/deny` | no permission: self-scoped: the signed-in session answers its own MCP consent request in its current organization; the grant never exceeds what the user holds, API keys refused (APIKeyRouteDenied) | separate: the caller's own MCP consent decision |  | see Requires |
| GET | `/oauth/authorize` | no permission: OAuth endpoints of the MCP authorization server: public by protocol; authorize only stores a request for the consent page, token and revoke are bound to a PKCE-protected code or a hashed token of the presenting client | system: MCP OAuth authorization endpoint: stores a request, no tenant data |  | see Requires |
| POST | `/oauth/device_authorization` | no permission: OAuth endpoints of the MCP authorization server: public by protocol; authorize only stores a request for the consent page, token and revoke are bound to a PKCE-protected code or a hashed token of the presenting client | system: MCP OAuth device authorization (RFC 8628): stores a terminal's request, no tenant data |  | see Requires |
| POST | `/oauth/register` | no permission: OAuth endpoints of the MCP authorization server: public by protocol; authorize only stores a request for the consent page, token and revoke are bound to a PKCE-protected code or a hashed token of the presenting client | system: MCP OAuth dynamic client registration (RFC 7591, off by default), no tenant data |  | see Requires |
| POST | `/oauth/revoke` | no permission: OAuth endpoints of the MCP authorization server: public by protocol; authorize only stores a request for the consent page, token and revoke are bound to a PKCE-protected code or a hashed token of the presenting client | system: MCP OAuth revocation endpoint, no tenant data |  | see Requires |
| POST | `/oauth/token` | no permission: OAuth endpoints of the MCP authorization server: public by protocol; authorize only stores a request for the consent page, token and revoke are bound to a PKCE-protected code or a hashed token of the presenting client | system: MCP OAuth token endpoint: issues tokens of a consented grant, no tenant data |  | see Requires |

---
title: "Sign-in and own account permissions"
parent: "Authorization reference"
grand_parent: "Identity and access"
nav_order: 31
---

<!-- Generated from the OpenCTEM source by `go run ./cmd/gen-authz-docs` in server/. Do not edit by hand. -->

# Sign-in and own account: permissions

Authentication, the caller's own account, notifications, assistant conversations, platform announcements, bootstrap data and the real-time socket.


## Who can do it

Built-in roles and role templates whose permissions pass each route. Owner and administrator are included where the route allows them.


## Routes

| Method | Path | Requires | Data scope | Step-up | Roles that pass |
|---|---|---|---|---|---|
| GET | `/api/v1/announcements` | no permission: any signed-in user (authMiddleware): the platform operator's active notices for the banner; plain text, no tenant data | system: platform operator notices (plain text); no tenant data |  | see Requires |
| DELETE | `/api/v1/assistant/conversations` | no permission: self-scoped: the caller's own assistant conversations, tenant+user from the session in every query; API keys and MCP connections refused; an answer reads only through the caller's own gated requests | separate: the caller's own assistant conversations (titles and dates), tenant+user from the session; no other person's rows, administrators included |  | see Requires |
| GET | `/api/v1/assistant/conversations` | no permission: self-scoped: the caller's own assistant conversations, tenant+user from the session in every query; API keys and MCP connections refused; an answer reads only through the caller's own gated requests | separate: the caller's own assistant conversations (titles and dates), tenant+user from the session; no other person's rows, administrators included |  | see Requires |
| POST | `/api/v1/assistant/conversations` | no permission: self-scoped: the caller's own assistant conversations, tenant+user from the session in every query; API keys and MCP connections refused; an answer reads only through the caller's own gated requests | separate: the caller's own assistant conversations (titles and dates), tenant+user from the session; no other person's rows, administrators included |  | see Requires |
| DELETE | `/api/v1/assistant/conversations/{id}` | no permission: self-scoped: the caller's own assistant conversations, tenant+user from the session in every query; API keys and MCP connections refused; an answer reads only through the caller's own gated requests | separate: the caller's own assistant conversations (titles and dates), tenant+user from the session; no other person's rows, administrators included |  | see Requires |
| GET | `/api/v1/assistant/conversations/{id}` | no permission: self-scoped: the caller's own assistant conversations, tenant+user from the session in every query; API keys and MCP connections refused; an answer reads only through the caller's own gated requests | separate: the caller's own assistant conversations (titles and dates), tenant+user from the session; no other person's rows, administrators included |  | see Requires |
| POST | `/api/v1/assistant/conversations/{id}/cancel` | no permission: self-scoped: the caller's own assistant conversations, tenant+user from the session in every query; API keys and MCP connections refused; an answer reads only through the caller's own gated requests | separate: the caller's own assistant conversations (titles and dates), tenant+user from the session; no other person's rows, administrators included |  | see Requires |
| POST | `/api/v1/assistant/conversations/{id}/messages` | no permission: self-scoped: the caller's own assistant conversations, tenant+user from the session in every query; API keys and MCP connections refused; an answer reads only through the caller's own gated requests | separate: the caller's own assistant conversations (titles and dates), tenant+user from the session; no other person's rows, administrators included |  | see Requires |
| GET | `/api/v1/assistant/status` | no permission: self-scoped: whether the caller's organization has the assistant on; no organization data; API keys and MCP connections refused | config: whether the organization has the assistant on, and why not; no rows |  | see Requires |
| POST | `/api/v1/auth/access-requests` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/access-requests/confirm` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/account-token` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/backchannel-logout` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/create-first-team` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/discover` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/forgot-password` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| GET | `/api/v1/auth/info` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| GET | `/api/v1/auth/info` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/login` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/logout` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/mfa/enroll/confirm` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/mfa/enroll/session` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/mfa/enroll/start` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/mfa/verify` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| GET | `/api/v1/auth/oauth/{provider}/authorize` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/oauth/{provider}/callback` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/onboarding/accept` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/onboarding/decline` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/onboarding/options` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/organization-deletion/cancel` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| GET | `/api/v1/auth/providers` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/refresh` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/register` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/resend-verification` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/reset-password` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/saml/{connection}/acs` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| GET | `/api/v1/auth/saml/{connection}/login` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/saml/{connection}/login` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| GET | `/api/v1/auth/saml/{connection}/metadata` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/saml/{connection}/test` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/sso-test/{provider}` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| GET | `/api/v1/auth/sso-test/{provider}/callback` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| GET | `/api/v1/auth/sso/providers` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| GET | `/api/v1/auth/sso/{provider}/authorize` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/sso/{provider}/callback` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| GET | `/api/v1/auth/step-up` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/step-up` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/token` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/auth/verify-email` | no permission: public auth flow / self-scoped (login, register, oauth, sso, saml, logout) | system: authentication flows |  | see Requires |
| POST | `/api/v1/me/2fa/email-code` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| POST | `/api/v1/me/2fa/replacement/complete` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| POST | `/api/v1/me/2fa/replacement/start` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| DELETE | `/api/v1/me/account` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets | yes | see Requires |
| GET | `/api/v1/me/account/deletion` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| GET | `/api/v1/me/admin-promotion` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| POST | `/api/v1/me/admin-promotion/accept` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| POST | `/api/v1/me/admin-promotion/decline` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| GET | `/api/v1/me/bootstrap` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| GET | `/api/v1/me/event-types` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| POST | `/api/v1/me/memberships/{id}/leave` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| GET | `/api/v1/me/modules` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| GET | `/api/v1/me/ownership-invitations` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| POST | `/api/v1/me/ownership-invitations/{id}/accept` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets | yes | see Requires |
| POST | `/api/v1/me/ownership-invitations/{id}/decline` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| POST | `/api/v1/me/pending-sign-in-link/cancel` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| POST | `/api/v1/me/pending-sign-in-link/complete` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| POST | `/api/v1/me/pending-sign-in-link/describe` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| POST | `/api/v1/me/sign-in-method-links/{provider}/complete` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| POST | `/api/v1/me/sign-in-method-links/{provider}/start` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| GET | `/api/v1/me/sign-in-methods` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| DELETE | `/api/v1/me/sign-in-methods/{id}` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| GET | `/api/v1/me/sso-links` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| DELETE | `/api/v1/me/sso-links/identities/{identity}` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| POST | `/api/v1/me/sso-links/{provider}/complete` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| POST | `/api/v1/me/sso-links/{provider}/start` | no permission: self-scoped: /me/* reads the caller's own perms/modules/roles | system: the caller's own permissions, groups and assets |  | see Requires |
| GET | `/api/v1/notifications` | no permission: tenant+user-scoped in handler | scoped: per-recipient scope on finding and asset notices |  | see Requires |
| GET | `/api/v1/notifications/preferences` | no permission: tenant+user-scoped in handler | scoped: per-recipient scope on finding and asset notices |  | see Requires |
| PUT | `/api/v1/notifications/preferences` | no permission: tenant+user-scoped in handler | scoped: per-recipient scope on finding and asset notices |  | see Requires |
| POST | `/api/v1/notifications/read-all` | no permission: tenant+user-scoped in handler | scoped: per-recipient scope on finding and asset notices |  | see Requires |
| GET | `/api/v1/notifications/unread-count` | no permission: tenant+user-scoped in handler | scoped: per-recipient scope on finding and asset notices |  | see Requires |
| PATCH | `/api/v1/notifications/{id}/read` | no permission: tenant+user-scoped in handler | scoped: per-recipient scope on finding and asset notices |  | see Requires |
| GET | `/api/v1/organization/settings/sso` | team role admin | config: organization settings |  | Owner, Administrator |
| POST | `/api/v1/organization/settings/sso/connections/{id}/disconnect` | team role owner | config: organization settings |  | Owner |
| GET | `/api/v1/organization/settings/sso/connections/{id}/removal` | team role owner | config: organization settings |  | Owner |
| GET | `/api/v1/organization/settings/sso/draft-tests/{test_id}` | team role admin | config: organization settings |  | Owner, Administrator |
| POST | `/api/v1/organization/settings/sso/drafts` | team role admin | config: organization settings | yes | Owner, Administrator |
| DELETE | `/api/v1/organization/settings/sso/drafts/{draft_id}` | team role admin | config: organization settings | yes | Owner, Administrator |
| PUT | `/api/v1/organization/settings/sso/drafts/{draft_id}` | team role admin | config: organization settings | yes | Owner, Administrator |
| POST | `/api/v1/organization/settings/sso/drafts/{draft_id}/reject` | team role owner | config: organization settings | yes | Owner |
| GET | `/api/v1/organization/settings/sso/drafts/{draft_id}/review` | team role owner | config: organization settings |  | Owner |
| POST | `/api/v1/organization/settings/sso/drafts/{draft_id}/tests` | team role admin | config: organization settings | yes | Owner, Administrator |
| POST | `/api/v1/organization/settings/sso/drafts/{draft_id}/turn-on` | team role owner | config: organization settings |  | Owner |
| GET | `/api/v1/users/me` | no permission: self-scoped: acts only on the authenticated user | system: the caller's own account |  | see Requires |
| PUT | `/api/v1/users/me` | no permission: self-scoped: acts only on the authenticated user | system: the caller's own account |  | see Requires |
| GET | `/api/v1/users/me/2fa` | no permission: self-scoped: acts only on the authenticated user | system: the caller's own account |  | see Requires |
| POST | `/api/v1/users/me/2fa/disable` | no permission: self-scoped: acts only on the authenticated user | system: the caller's own account |  | see Requires |
| POST | `/api/v1/users/me/2fa/enable` | no permission: self-scoped: acts only on the authenticated user | system: the caller's own account |  | see Requires |
| POST | `/api/v1/users/me/2fa/recovery-codes` | no permission: self-scoped: acts only on the authenticated user | system: the caller's own account |  | see Requires |
| POST | `/api/v1/users/me/2fa/setup` | no permission: self-scoped: acts only on the authenticated user | system: the caller's own account |  | see Requires |
| POST | `/api/v1/users/me/change-password` | no permission: self-scoped: acts only on the authenticated user | system: the caller's own account |  | see Requires |
| GET | `/api/v1/users/me/preferences` | no permission: self-scoped: acts only on the authenticated user | system: the caller's own account |  | see Requires |
| PUT | `/api/v1/users/me/preferences` | no permission: self-scoped: acts only on the authenticated user | system: the caller's own account |  | see Requires |
| DELETE | `/api/v1/users/me/sessions` | no permission: self-scoped: acts only on the authenticated user | system: the caller's own account |  | see Requires |
| GET | `/api/v1/users/me/sessions` | no permission: self-scoped: acts only on the authenticated user | system: the caller's own account |  | see Requires |
| DELETE | `/api/v1/users/me/sessions/{sessionId}` | no permission: self-scoped: acts only on the authenticated user | system: the caller's own account |  | see Requires |
| GET | `/api/v1/users/me/tenants` | no permission: self-scoped: acts only on the authenticated user | system: the caller's own account |  | see Requires |
| GET | `/api/v1/ws` | no permission: session (cookie or Bearer, no API keys) through the tenant chain: SSO enforcement, IP allowlist, RequireTenant, active membership (realtimeMiddlewares); socket bound to the session and closed on revocation or expiry; channels authorized per subscription by Hub.defaultAuthorize | scoped: finding and triage channels need the finding in scope |  | see Requires |

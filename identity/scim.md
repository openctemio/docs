---
title: SCIM provisioning
parent: Identity and access
nav_order: 9
---

# SCIM 2.0 provisioning

See how it works: [SCIM provisioning flow](../how-it-works/identity/scim.md).

With SCIM 2.0 your identity provider (for example Okta or Microsoft Entra ID) creates, updates and
deactivates members of one organization. Deactivation in the identity provider suspends the
membership and revokes the person's sessions immediately.

SCIM manages memberships. Sign-in is separate: combine it with [organization SSO](index.md#ways-to-sign-in)
or let provisioned people set a password.

## 1. Create a SCIM token

In the organization, **Organization settings > People and access > Directory sync (SCIM)** (the owner generates and revokes tokens; admins can view them):

1. Select **Generate token**, give it a name (for example `Okta production`), choose when it
   expires (30, 90, 180 or 365 days; the API accepts 1 to 365 as `expires_in_days`) and confirm
   with [step-up re-authentication](two-factor.md#step-up-re-authentication).
2. Copy the token (`oct_scim_...`). It is shown once. It is stored only as a keyed hash.

| Action | Who |
|---|---|
| List tokens, edit group mappings (except to `admin`; saving needs step-up) | owner or admin |
| Create or rotate a token | owner, with step-up |
| Revoke a token | owner |
| Map a group to `admin` | owner |

Every token expires. Before it does, select **Rotate** on its row (or
`POST /api/v1/scim-tokens/{id}/rotate`, optionally with `expires_in_days`): a new token with the
same name is shown once, and the old one keeps working for 24 hours so you can paste the new
value into the identity provider. The list shows each token's expiry; an expired token shows as
**Expired** and is refused like an unknown one. Tokens created before expiry existed expire 90 days
after the upgrade that introduced it: rotate them before then. Revoke a token when the
integration is retired. One token belongs to one organization, and the organization is always
taken from the token, never from the request.

## 2. Configure the identity provider

| Setting | Value |
|---|---|
| SCIM base URL | `https://<app>/scim/v2`, shown with a copy button on the same page under **Directory sync address**. `<app>` is the address people open in the browser (`APP_URL`); the bundled gateway sends `/scim/v2` to the API. It is not the platform console's site. |
| Authentication | HTTP header `Authorization: Bearer oct_scim_...` |

### Microsoft Entra ID

In the Microsoft Entra admin center, open the enterprise application you use for SSO (or create a
non-gallery one, **Enterprise applications > New application > Create your own application**):

1. **Provisioning**, then **Get started** (or **New configuration**). **Provisioning Mode**:
   **Automatic**.
2. **Admin Credentials**: **Tenant URL** `https://<app>/scim/v2?aadOptscim062020`, **Secret Token**
   the `oct_scim_...` token. The `aadOptscim062020` flag makes Entra send `active` as a true or false
   value, which OpenCTEM needs to suspend people. Click **Test Connection**, then **Save**.
3. **Mappings > Provision Microsoft Entra ID Users**: keep `userName`, `active`,
   `emails[type eq "work"].value` and `externalId`. OpenCTEM reads the email (else `userName`) and
   `active`; it refuses updates of other attributes (`400 invalidPath`), which then show as failures
   in the provisioning log, so delete the other mappings. **Provision Microsoft Entra ID Groups**:
   keep `displayName`, `members` and `externalId` when you use [roles from groups](#roles-from-groups).
4. **Settings > Scope**: **Sync only assigned users and groups**. Assign the users and groups under
   **Users and groups**.
5. **Provisioning Status**: **On**, then **Save**. Entra runs a first cycle and then one about every
   40 minutes; **Provision on demand** pushes one user at once for a test.

Unassigning a user (or disabling them) makes Entra send `active:false`, which suspends the
membership at once; deleting them later sends `DELETE`, which offboards the member.

### Okta

In the Okta application (the SAML or OIDC one, or a new **SCIM 2.0 Test App** from the catalog):
**General > App Settings > Provisioning: SCIM**, then on the **Provisioning** tab, **Integration**:
**SCIM connector base URL** `https://<app>/scim/v2`, **Unique identifier field for users** `email`,
**Supported provisioning actions** **Push New Users** and **Push Groups**,
**Authentication Mode** **HTTP Header** with the `oct_scim_...` token. **Test Connector
Configuration**, **Save**. Under **To App**, enable **Create Users** and **Deactivate Users**.

Supported:

| Resource | Operations |
|---|---|
| Discovery | `GET /ServiceProviderConfig`, `/ResourceTypes`, `/Schemas` |
| Users | `GET /Users` (paged, and with `filter`, for example `userName eq "alice@example.com"`), `POST /Users`, `GET`, `PUT`, `PATCH`, `DELETE /Users/{id}` |
| Groups | `GET /Groups` (paged; `filter` takes `displayName eq "..."` or `externalId eq "..."`), `POST /Groups`, `GET`, `PUT`, `PATCH`, `DELETE /Groups/{id}` |

Lists page with `startIndex` and `count`. The default `count` is 100 and the maximum 200, as
ServiceProviderConfig advertises (v0.28.0 and later; before it, `/Groups` returned every group and a
very large `count` returned every member). A negative `count` returns no resources. On groups, only
`displayName eq` and `externalId eq` filters work, which is the lookup an identity provider makes
before it creates a group; any other filter answers `400 invalidFilter`.

Renaming a group from Okta or Microsoft Entra ID (a `replace` on `displayName`) renames it, keeps its
members and re-derives their roles for the new name (v0.28.0 and later). A members `replace` that
contains an unreadable id is refused instead of emptying the group.

Bulk operations are not supported. On users, `PUT` and `PATCH` change only `active`; other attribute
changes are ignored or refused with `400 invalidPath`. `PATCH` on groups accepts both member-array
and `members[value eq "..."]` filter styles. A group keeps only the organization's own active
members (v0.18.0 and later): creating or replacing a group and both member patches drop any other
id as if it were unknown, so a SCIM client cannot use a group to probe for, or pre-assign roles to,
accounts outside the organization. If the membership lookup fails, the change is refused.

A platform administrator who can change an organization's limits can turn SCIM off for it. While it is off, creating users, reading and group
changes are refused, but removing people still works: `DELETE`, `PUT` and `PATCH` on a user pass, and
the handler accepts only an outcome that removes access (`active:false`, or a delete). `active:true` is
refused with `403`. A leaver is therefore deprovisioned even after SCIM was turned off. The refused calls answer `403` with "SCIM provisioning is not available for this organization" (an unreadable limit answers `503`).

The organization's IP allowlist does not apply to SCIM requests (the caller is the identity
provider's service); the token is the boundary.

## What each operation does

| Operation | Effect |
|---|---|
| `POST /Users` | Normalises the email to lower case, finds or creates a passwordless account, and adds an active membership with the `viewer` role (least privilege: no data until a team includes the person), unless an identity-provider group maps them higher. Re-sending an existing active member is idempotent. An email that already has an account but is not a member is attached only when the organization has DNS-verified that email domain; otherwise the answer is `409 uniqueness` and the person must be invited. The organization's allowed email domains apply. |
| `PATCH active:false` | Suspends the membership: sessions are revoked, connected AI applications are ended and cached permissions are cleared at once. |
| `PATCH active:true` | Re-activates the membership. |
| `DELETE /Users/{id}` | Offboards the member (access, keys, groups and grants removed). If the person still owns work that must be reassigned, the membership is suspended instead and the organization's admins are notified to finish offboarding. |

The account itself (global to the installation) is kept; other organizations are not affected.
Provisioned people sign in through the organization's SSO. Before v0.24.2 they could also set a
password with **Forgot password**; from v0.24.2 an account the organization's SSO signed in and
that has no password gets none by email (see [Sign-up and invitations](sign-up-and-invitations.md)).

## Roles from groups

Group membership in the identity provider can set a member's organization role:

- A group whose display name is `member` or `viewer` (case-insensitive) maps its members to that role.
- Any group can be mapped to a role under **Organization settings > People and access > Directory
  sync (SCIM)**, section **Group roles** (from v0.35.0): choose **Add group**, type the **Directory
  group** as it is named in your identity provider, pick **Admin**, **Member**, **Remediation lead**, **Remediator** or **Viewer**, and
  save. Saving asks for a recent second factor.
- The same over the API is `PUT /api/v1/scim-tokens/group-mappings`:

  ```json
  {"mappings": {"OpenCTEM-Admins": "admin", "OpenCTEM-Analysts": "member"}}
  ```

  Use an owner or admin session.
- A member's role is the highest role among their mapped groups (`admin` > `member` > `fix_lead` > `fixer` > `viewer`). With
  no mapped group nothing is raised: a provisioned person stays `viewer`. To give SCIM users the
  member role, map a group to `member`.
- From v0.36.1, a person who leaves the group that gave their role, and is in no other role group,
  falls back to `viewer`. Before, only administrators were lowered, to `member`. A role given by
  hand stays unless it is the same as the one the group gives. The owner is never changed. The
  audit entry names the group that was left.
- **Admin is the owner's decision.** Only an owner can add, change or remove a mapping to `admin`, and
  only an owner-configured mapping grants admin. SCIM never demotes an administrator who was
  appointed by hand until the owner has configured at least one admin mapping.
- `owner` can never be assigned through SCIM, and the owner's role is never changed by SCIM.
- Saving mappings re-applies them to current group members immediately and is audited.

## Audit

Membership and role changes made through SCIM are written to the organization audit log with the token
id and prefix in the metadata. Role changes are high severity. See [Audit log](../security/audit-log.md).

## Troubleshooting

| Symptom | Cause |
|---|---|
| `401` | The token is revoked, expired or wrong. Rotate it, or generate a new one (the old value cannot be shown again). |
| Everyone is `viewer` | Expected without a group mapping. Map a group to `member` or higher. |
| Admin group members are not promoted | The admin mapping was not saved by an owner. Have an owner save the mappings again. |
| `403` when saving mappings | Only an owner may change a mapping to `admin`. |
| `409 uniqueness` on create | The email already has an account on the installation and the domain is not verified for the organization. Invite the person instead. |
| Entra provisioning log: `400 invalidPath` "only 'active' replace is supported" | Entra sent an update of another attribute (remove that mapping), or sent `active` as text: add `?aadOptscim062020` to the Tenant URL. |
| Entra **Test Connection** fails | The Tenant URL is not `https://<app>/scim/v2` (check that the address answers from the internet) or the token is wrong, revoked or expired. |
| A deprovisioned user still appears | Deactivation suspends the membership; the global account remains. |

---
title: Organization sign-in security
parent: Identity and access
nav_order: 10
---

# Organization sign-in security and the IP allowlist
{: .no_toc }

An organization's owner decides how its people sign in: two-factor authentication, how often they
confirm their identity again, email verification for new accounts and the networks they may come
from (the IP allowlist). The **Security overview** page scores how well the organization is
protected and lists what to fix first.

1. TOC
{:toc}

## Who can do it

| Action | Who |
|---|---|
| Open **Sign-in** and **Security overview** | Owners and administrators (permission `team:update`) |
| Change the sign-in settings, including the IP allowlist | The organization **owner** only, with step-up re-authentication |

An administrator sees the page read-only, with "Only the organization owner can change these
settings." Single sign-on itself and the verified SSO domains are set up by the platform
administrator; see [Microsoft Entra ID](sso-entra-id.md) and [SAML 2.0](sso-saml.md).

## Where the settings are

**Organization settings > Sign-in and oversight > Sign-in** (`/settings/sign-in`) has two tabs:

- **Sign-in**: **Two-factor authentication** (**Require for owners and administrators**,
  **Require for everyone**, **SSO must prove two-factor**), **Re-verification**, **New accounts**
  (email verification) and **Network restriction** (the IP allowlist).
- **Joining**: **Who may join** (who may be invited, allowed email domains, **Approve new SSO
  members**), personal accounts and SSO exceptions, **Verified domains**, **Trusted organizations**
  and **SSO changes**.

Two-factor and re-verification are described in [Two-factor authentication](two-factor.md); joining
in [Sign-up and invitations](sign-up-and-invitations.md). This page covers the IP allowlist and how a
change is saved.

## Restrict the organization to your networks (IP allowlist)

### Before you start

- Know the public addresses your people come from: the office egress addresses and the VPN
  gateways. OpenCTEM sees the address of the last hop before it, so behind a VPN, proxy or NAT that
  is the gateway's address, not the device's.
- On a self-hosted installation behind a reverse proxy or load balancer, the operator must list that
  proxy in `SERVER_TRUSTED_PROXIES` (comma-separated CIDRs) on the API. Only then does the API read
  the client address from the forwarding headers; otherwise every request seems to come from the
  proxy.
- Keep a way back in: the owner's own address must be on the list (the page refuses a list that
  would lock you out), and at least one owner should be able to reach an allowed network (office or
  VPN). The platform console cannot change an organization's list.

### Steps

1. Open **Organization settings > Sign-in and oversight > Sign-in**, tab **Sign-in**, section
   **Network restriction**.
2. Under **IP allowlist**, enter one IP address or CIDR range per line, for example
   `203.0.113.10` or `198.51.100.0/24` (IPv6 works the same, for example `2001:db8::/32`).
   **Your current IP:** shows the address the server sees; **Add my IP** adds it.
3. Save with the bar at the bottom of the page and confirm your identity (step-up).
4. When the change makes the organization easier to get into (an emptied list: "The IP allowlist is
   emptied: every network may connect.", or more networks: "The IP allowlist allows more
   networks."), the **Weaken sign-in security?** dialog lists it; click **Save anyway** to confirm.

What you see when it worked: the toast "Sign-in settings saved", the page shows who changed it last,
every owner and administrator gets an in-app notice naming who changed what, and the organization's
audit log records the change (a weakening one with **High** severity). The list applies on every API
replica within about 30 seconds.

An empty list means no IP restriction.

### What the list covers

The list applies to everything that acts as a member of the organization, whatever the credential,
for the organization the request acts on:

- people's sessions in the web app;
- the organization's API keys (`oct_...`) and service account keys;
- AI assistants connected over MCP (their keys and their OAuth access tokens).

It does **not** apply to:

- sensors (they run in scan zones and customer networks, with their own keys);
- SCIM provisioning from your identity provider (`/scim/v2`): the identity provider calls from its
  own cloud, and blocking it would also stop deprovisioning leavers. The SCIM token is the boundary;
- inbound integration webhooks (for example Jira), which carry their own secret;
- the sign-in pages themselves, and the platform console.

A request from another address is refused with `403 IP_NOT_ALLOWED`. The entries are matched
exactly: an invalid line never matches anything, and when the organization's policy cannot be read
the request is refused rather than let through.

## Security overview

**Organization settings > Sign-in and oversight > Security overview** (`/settings/security`, owners
and administrators) checks how well the organization is protected and lists what to fix first:
two-factor for owners and administrators, members without a second factor, email verification, the
IP allowlist, members who have not signed in for 90 days, pending requests to join, API keys that
expire soon or are unused, idle directory sync tokens, sensor job opt-ins, a verified domain and
active support access. Each check says **Passed**, **Warning**, **Risk** or **Information**, with a
link to the page that fixes it, and the page shows a score out of 100 (the two two-factor checks
weigh three times as much as the others; information checks do not count). The same score and the
first three things to fix appear under **Needs attention** at the top of the settings overview. Below the checks, **Rules you can tighten** (from v0.33.2) lists every rule that blocks work and is off by default (approval levels, closing mode, retest closes, scan approval, review before inventory, custom templates, sensor results without a command, AI assistant scopes, API key lifetime and more). Each row shows the value in force, whether it is tightened, who last changed it and a link to its page. These rows do not change the score.

## Security notes

- Only the owner can loosen or tighten sign-in security, after re-authenticating, and every change
  is announced to the owners and administrators and audited.
- The client address comes from the connection, or from forwarding headers only when the hop is in
  `SERVER_TRUSTED_PROXIES`, so a client cannot claim an allowed address with a header.
- The list does not replace two-factor authentication or single sign-on; use it in addition.

## Troubleshooting

| What you see | Cause and fix |
|---|---|
| "Saving it would lock you out. Include your current IP (or a range containing it), or leave the list empty." (`IP allowlist must include your current IP address`) | The list does not contain the address the server sees for you. Click **Add my IP**, or add the range that contains it. |
| Everyone is refused right after saving, with "Access to this organization from your network is not allowed" (`403 IP_NOT_ALLOWED`) | The addresses are not the ones the server sees. Behind a reverse proxy, add the proxy to `SERVER_TRUSTED_PROXIES`; behind a VPN or NAT, list the gateway's public address. An owner connects from an allowed network (office or VPN) and fixes or empties the list. |
| "Access to this organization could not be verified" (`403 IP_NOT_ALLOWED`) | The API could not read the organization's policy and refused the request (it never fails open). Retry; check the database and the API log. |
| A script with an API key gets `403 IP_NOT_ALLOWED` | API keys are covered too: run the script from an allowed address, or add its address. |
| **Your current IP** shows a private address (for example `10.0.0.5`) | The API sees your proxy's or the container network's address: set `SERVER_TRUSTED_PROXIES` on the API. |
| The fields are greyed out with "Only the organization owner can change these settings." | You are an administrator. Ask an owner. |
| Directory sync still works from the identity provider | Expected: SCIM is outside the list. |

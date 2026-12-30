---
title: Single sign-on with SAML
parent: Identity and access flows
grand_parent: How it works
nav_order: 7
description: How a SAML sign-in is started, how the platform checks the signed assertion, and who it lets in.
---

# Single sign-on with SAML
{: .no_toc }

An organization can sign its people in with a SAML identity provider. The
platform sends a request to the provider, receives a signed assertion back,
checks it strictly, and opens a session for a member. A platform administrator
sets up the provider's certificates; the organization's owner approves the
change when the organization has one.

1. TOC
{:toc}

## The flow

```mermaid
sequenceDiagram
    autonumber
    actor U as Person
    participant B as Browser
    box Platform
    participant P as Platform API
    participant R as Replay store
    end
    box Identity provider
    participant I as SAML IdP
    end
    U->>B: Continue with your organization
    B->>P: start SAML for the organization
    P->>P: provider configured and enabled
    P-->>B: redirect to the IdP, request id in a 5 minute cookie
    B->>I: authentication request
    I-->>B: signed response, posted back
    B->>P: response to the assertion consumer
    P->>P: strict parse, one assertion with its own signature, no SHA-1, not encrypted
    P->>P: signature by a configured certificate, audience, destination, times, request id
    P->>R: assertion id seen before?
    alt any check fails, or replay
        P-->>B: sign-in page, single sign-on could not be completed
    else valid
        P->>P: find the account by the IdP's persistent id, scoped to the organization
        P->>P: member, or join under the just-in-time rules
        P-->>B: session cookies, redirect into the console
    end
```

1. The person clicks **Continue with your organization** on the organization's
   sign-in page, or enters a work email on a verified domain. The platform sends
   the request by redirect and remembers its id in a cookie for 5 minutes.
2. The response must hold exactly one assertion, signed on its own by one of
   the organization's configured certificates (up to five). SHA-1, encrypted
   assertions and artifact responses are refused.
3. The audience, the destination, the validity times (3 minutes of clock
   skew) and the request id must match. Each assertion id is accepted once.
4. The account is found by the provider's persistent id, scoped to the
   organization. For Microsoft Entra ID, the directory id in the assertion
   must match the issuer.
5. Membership and just-in-time sign-up follow the same rules as OIDC: a
   verified email domain, just-in-time on, and the role **Member**,
   **Remediator** or **Viewer**.

The platform administrator can try the connection before turning it on with
[Test sign-in](../../identity/sso-saml.md#test-sign-in), which opens no session.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| The assertion fails a check, is replayed or too old | "Single sign-on could not be completed. Try again, or contact your administrator." | An administrator checks the certificates and the clock. |
| The provider is disabled | The same message | Enable it in the organization's SSO settings. |
| A certificate is close to expiry | Owners are alerted 30, 7 and 1 days before | Add the new certificate before the old one expires. |
| You are not a member, or your account has a password | "This sign-in could not be completed." and what to do. It is one answer, so that it does not tell who has an account | If you have a password, sign in with it. Otherwise ask an administrator to invite you. |

## Security

- **Trust boundary.** Only an assertion signed by a configured certificate
  is trusted. The platform holds no secret of the provider, only public
  certificates.
- **Replay.** Every assertion id is stored until it can no longer be valid,
  and the store fails closed.
- **Organization isolation.** The provider, its certificates and the
  identities it creates belong to one organization.

## Related

- [SAML single sign-on](../../identity/sso-saml.md)
- [Sign-in methods](../../identity/sign-in-methods.md)
- [Single sign-on with OIDC](sso-oidc.md)

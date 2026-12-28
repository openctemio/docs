---
title: Password sign-in
parent: Identity and access flows
grand_parent: How it works
nav_order: 3
description: How a password sign-in is checked, when an account is locked, and how the person reaches an organization.
---

# Password sign-in
{: .no_toc }

A person signs in with email and password. The platform checks the password,
asks for the second factor when one is required, opens a session and then
issues an access token for one organization at a time. A person with no
organization lands in their account space.

1. TOC
{:toc}

## The flow

```mermaid
sequenceDiagram
    autonumber
    actor U as Person
    participant B as Console
    box Platform
    participant P as Platform API
    end
    U->>B: email and password
    B->>P: sign in, at most 5 a minute from one address
    P->>P: CAPTCHA required after 3 failures from this address in 15 minutes
    P->>P: check the password, constant time for unknown emails
    alt wrong, unknown or locked account
        P-->>B: Invalid email or password, failure counted
    else second factor required
        P-->>B: two-factor step, see Two-factor
    else accepted
        P->>P: session and refresh token, oldest session ended above 10
        P-->>B: refresh and CSRF cookies, list of organizations
    end
    alt one organization
        B->>P: token for that organization
    else several
        U->>B: Select an organization to continue
        B->>P: token for the chosen organization
    else none
        B->>P: account-only token
        P-->>B: Welcome, account space only
    end
    P->>P: member, organization open, organization rules met
    P-->>B: access token for 15 minutes, refresh token rotated
```

1. After 3 failed sign-ins from one address within 15 minutes, a CAPTCHA is
   required, when CAPTCHA is configured.
2. A wrong password, an unknown email and a locked account all get the same
   answer: "Invalid email or password."
3. After 5 failures in a row the account is locked for 15 minutes. Each
   further run of 5 failures doubles the lock, up to 24 hours. Wrong
   authenticator codes and wrong step-up attempts count too. The counter
   resets only after a complete sign-in. The password step still answers a
   locked account like a wrong password; after three refused passwords the
   sign-in page explains, for every account, that repeated failures lock an
   account for a few minutes. Where the person has already proved the password
   (the second-factor step, step-up, changing the password), `403 ACCOUNT_LOCKED`
   carries the end of the lock (`details.params.until`) and the
   console says when to try again.
   From v0.36.4 each 24 hours without a failure or a lock take away one run
   of 5 failures, and a try during a lock is refused but does not make the lock
   longer. A new password or an unlock clears the failures.
4. A person may have at most 10 sessions. A new one ends the oldest.
5. The organization token is issued only when the person is a member, the
   organization is not suspended, and its rules are met: single sign-on,
   two-factor, verified email.
6. With no organization, the person gets an account-only token. It reaches
   the profile, security settings, sessions, invitations and organization
   creation, and nothing else.

### Passwords and browsers

From v0.36.4:

- Password links and the change password form name the account, so a password
  manager stores the new password under the right one. The address follows the token
  in the link, after `&`: a script that reads the token stops there.
- Where a password is chosen, the form warns about accented or other non-English
  letters and about a space at the start or end. Password fields say when Caps Lock
  is on.
- After days away the sign-in page says "Your session expired. Sign in again."
- A tab left open during an upgrade reloads once when nothing was typed. With
  unsaved input it stays as it is and offers **Reload**. This works from the next
  upgrade on.

### Signing out

Signing out ends the session, revokes its refresh tokens and blocks its
access tokens at once. Resetting the password ends every session.
From v0.36.4, when the sign-out cannot reach the server, the page says "You are
still signed in" and offers **Try again**. The API answers `503` when the session
could not be ended.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| Wrong password or locked account | "Invalid email or password." | Wait and try again, or reset the password. A new password also ends the lock. |
| The person is sure of the password and is still refused | "Invalid email or password." | From v0.38.0 a platform administrator searches the address in the console: [Why somebody cannot sign in](../../console/organizations-and-users.md#why-somebody-cannot-sign-in). |
| Too many attempts from one address | CAPTCHA, or too many requests | Solve the CAPTCHA, or wait a minute. |
| Too many single sign-on requests from one address | `429` | Wait a minute. Single sign-on has its own limit, 60 a minute per address for each step, so it does not spend the password limit. |
| The account is blocked | Account suspended | Contact your administrator. |
| The email is not verified | Email not verified | Open the verification link. |
| The organization is suspended | "Organization suspended" | Contact the platform operator. |
| The organization requires single sign-on | Sign in with SSO required | Use **Sign in with SSO**. |
| The organization requires two-factor | Two-factor enrolment | Enrol when asked. |

## Security

- **No enumeration.** Every reason for a refused password gets the same
  answer and takes the same time.
- **Cookies.** The refresh token is in an HttpOnly cookie and never in the
  answer body. The access token lasts 15 minutes. The grace for a
  token that was just rotated needs the browser's own client binding as well as
  the same user agent, so a copied token cannot use it.
- **Organization isolation.** Each access token names one organization. Its
  membership is checked again on every request.
- **Audit.** Sign-in, failures and sign-out are audited. From v0.38.0 refused tries that
  belong to no account with a password are kept for platform administrators for 30 days,
  with a keyed hash instead of the address.

## Related

- [Sign-in methods](../../identity/sign-in-methods.md)
- [Sign-in configuration](../../identity/sign-in-configuration.md)
- [Two-factor and the two-factor floor](two-factor.md)
- [Sessions and CSRF](sessions-csrf.md)

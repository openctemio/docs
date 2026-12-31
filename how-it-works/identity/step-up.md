---
title: Step-up re-authentication
parent: Identity and access flows
grand_parent: How it works
nav_order: 5
description: How sensitive actions ask for a fresh proof of identity inside a signed-in session.
---

# Step-up re-authentication
{: .no_toc }

A few actions, such as creating an API key, deleting an organization or
accepting ownership, need a recent proof of identity even when the person is
signed in. The console shows **Confirm it is you**, the person proves
themselves once, and for the next 10 minutes the session may do such actions.

Only a small core of actions always asks. Every other protected action is a
sensitive action, and it asks only when the organization turns it on (off by
default). An owner turns it on at **Settings > Security > Sign-in**,
**Re-verification** (every time, 10 minutes, 1 hour, 4 hours, 8 hours or
once per sign-in). See the
[re-verification policy](../../identity/two-factor.md#re-verification-policy)
for the core actions and the choices.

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
    participant IDP as Identity provider
    end
    U->>B: sensitive action
    B->>P: request
    P->>P: permission check first, then proof within the window of the rule?
    alt recent proof
        P-->>B: done
    else no recent proof
        P-->>B: step-up required
        B->>P: which proof is possible
        alt authenticator enrolled
            U->>B: current code, no backup code
        else local account without two-factor
            U->>B: password
        else single sign-on account
            B->>IDP: sign in again, forced
            IDP-->>P: new sign-in time
        end
        B->>P: proof, at most 5 a minute
        P->>P: check, stamp the session
        B->>P: the request again
        P-->>B: done
    end
```

1. The proof is stored on the session on the server. No extra token
   travels with requests.
2. The window (10 minutes for a core action) starts at the proof and is not
   extended by use.
3. With an authenticator, only a current code is accepted: not the
   password, not a backup code, and not a code already used.
4. For single sign-on accounts, the platform asks the provider for a fresh
   sign-in and uses the provider's sign-in time.
5. Linking or unlinking a sign-in method asks for the proof in the same
   request instead.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| Wrong code or password | Refused, the failure counts towards the account lock | Try again with a current code. |
| The code was already used | Code used | Wait for the next code. |
| API key request to a step-up action | Step-up not available | Do it in the console. API keys cannot do these actions. |
| Single sign-on account | Sign in again | Sign in at your provider when asked. |
| Single sign-on account whose provider does not say when you signed in (Google Workspace, or Entra ID without the `auth_time` claim) | The confirmation fails | Turn on an authenticator under **Account settings > Security**, or add the claim. |

## Security

- **Bound to the session.** A proof made in one session does not help
  another.
- **Audit.** Every proof and every failed proof is audited.
- **Policy floor.** Core actions (deleting the organization, ownership,
  security settings, SSO and SCIM changes, API keys, proxy pools, revealing a
  secret, resetting a member's second factor, removing a member, support
  access and privileged role grants) ask every time or once per
  10 minutes in every organization, and cannot be turned off. API keys and
  connected-app tokens never pass core or sensitive actions, even when
  sensitive actions are off.
- **Sensitive actions off.** An action that does not ask is still audited,
  with the rule that applied. Two-factor at sign-in is not affected.

## Related

- [Two-factor authentication and step-up](../../identity/two-factor.md)
- [Two-factor and the two-factor floor](two-factor.md)

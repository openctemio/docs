---
title: How organization sign-in works
parent: Identity and access
nav_order: 0.6
---

# How organization sign-in works
{: .no_toc }

Six short pictures of what happens in v0.37.0. To choose a setup, start with
[Which sign-in should I use?](choose-sign-in.md)

1. TOC
{:toc}

## Sign in with OpenID Connect

Microsoft Entra ID, Google Workspace and Okta.

```mermaid
%%{init: {"flowchart": {"nodeSpacing": 18, "rankSpacing": 32, "padding": 8}}}%%
flowchart TD
    A["Open the organization's<br/>sign-in address"] --> B["Choose the button,<br/>for example Microsoft"]
    B --> C["Sign in at the provider"]
    C --> D["OpenCTEM checks the answer:<br/>signature, directory, one-time code"]
    D --> E{"Is this identity linked<br/>to an account?"}
    E -->|Yes, and a member| F["The organization opens"]
    E -->|No| G["See: first sign-in"]
```

OpenCTEM recognises a person by the directory and by the person's permanent id there, not by the email
address. A new address does not break the sign-in, and a reused address does not open an old account.

{: .note }
In v0.37.0 the page can stay on **Loading...** after you sign in at the provider with OpenID Connect.
You are signed in: open `https://<app>/auth/continue` in the same browser. A fix is on the way.

## Sign in with SAML

```mermaid
%%{init: {"flowchart": {"nodeSpacing": 18, "rankSpacing": 32, "padding": 8}}}%%
flowchart TD
    A["Open the organization's<br/>sign-in address"] --> B["Sign in at the<br/>SAML provider"]
    B --> D["The browser brings back<br/>a signed answer"]
    D --> E["OpenCTEM checks certificate,<br/>time and request"]
    E --> F{"Does the account<br/>have a password?"}
    F -->|No| G["It opens, if the person<br/>may come in"]
    F -->|Yes| H["Refused: use<br/>the password"]
```

An answer that OpenCTEM did not ask for is refused. Start at OpenCTEM, or give the tile in your
provider's portal the **Login URL** of the connection.

## First sign-in with an account that has a password

```mermaid
%%{init: {"flowchart": {"nodeSpacing": 18, "rankSpacing": 32, "padding": 8}}}%%
flowchart TD
    A["Sign in with your password"] --> B["Open Account, Security"]
    B --> C["Click Link next to<br/>the organization"]
    C --> D["Confirm with your<br/>authenticator code"]
    D --> E["Sign in at the provider"]
    E --> F["Linked. Other devices<br/>are signed out"]
    F --> G["Next time: use the<br/>provider's button"]
```

OpenCTEM never links accounts by itself, even when the addresses are the same. Otherwise somebody
else's directory could open your account. This works with OpenID Connect, not yet with SAML.

## A new person joins

```mermaid
%%{init: {"flowchart": {"nodeSpacing": 18, "rankSpacing": 32, "padding": 8}}}%%
flowchart TD
    A["A new person signs in<br/>at the provider"] --> B{"Auto-provision on, and<br/>email domain verified?"}
    B -->|Yes| C["Account and membership<br/>are created"]
    C --> D["The person starts as<br/>viewer, fixer or member"]
    B -->|No| E["Refused"]
    E --> F["An owner or administrator<br/>sends an invitation"]
```

Single sign-on never makes anyone an owner or administrator.

## Single sign-on is required

```mermaid
%%{init: {"flowchart": {"nodeSpacing": 18, "rankSpacing": 32, "padding": 8}}}%%
flowchart TD
    A["Somebody opens<br/>the organization"] --> B{"Signed in through<br/>its own provider?"}
    B -->|Yes| C["It opens"]
    B -->|No| D{"Is the person<br/>an owner?"}
    D -->|No| E["Refused, unless<br/>excepted"]
    D -->|Yes| F{"Password and<br/>second factor?"}
    F -->|No| H["Refused"]
    F -->|Yes| G["Emergency sign-in,<br/>others are told"]
```

If the provider stops working, an owner signs in with password and second factor and repairs the
connection or asks the platform administrator to turn the requirement off.

{: .warning }
Do not remove the last connection while single sign-on is required. Members could not get in until an
owner or the platform administrator repairs it.

## Somebody leaves

```mermaid
%%{init: {"flowchart": {"nodeSpacing": 18, "rankSpacing": 32, "padding": 8}}}%%
flowchart TD
    A["Disabled in<br/>the directory"] --> B["The provider refuses<br/>new sign-ins"]
    B --> C{"Is SCIM<br/>set up?"}
    C -->|Yes| D["Membership suspended,<br/>sessions ended"]
    C -->|No| E["Open sessions go on<br/>until they expire"]
    E --> F["Remove the member<br/>in OpenCTEM"]
```

Without SCIM an open session can last up to 30 days with the default settings. Remove the member in
OpenCTEM when access must end at once.

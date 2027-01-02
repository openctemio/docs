---
title: Which sign-in should I use?
parent: Identity and access
nav_order: 0.5
---

# Which sign-in should I use?
{: .no_toc }

This page helps you choose. Each row links to the setup steps.

1. TOC
{:toc}

## The short answer

```mermaid
%%{init: {"flowchart": {"nodeSpacing": 18, "rankSpacing": 32, "padding": 8}}}%%
flowchart TD
    A{"Does your organization<br/>have a directory?"}
    A -->|No| P["Password and<br/>two-factor"]
    A -->|Yes| B{"SAML required,<br/>or server offline?"}
    B -->|Yes| S["SAML"]
    B -->|No| C{"Microsoft,<br/>Google or Okta?"}
    C -->|Yes| O["OpenID<br/>Connect"]
    C -->|No| T["SAML"]
```

A directory is the system that holds your company's accounts, such as Microsoft Entra ID (used by
Microsoft 365), Google Workspace or Okta.

Your platform administrator can let organizations connect Microsoft or Google themselves:
[Set up your organization's own sign-in](organization-prepares-its-sign-in.md).

## Choose by what you have

| You have | Use | Setup |
|---|---|---|
| Microsoft 365 or Entra ID | OpenID Connect | [Microsoft, step by step](sso-entra-id-oidc.md) |
| Google Workspace | OpenID Connect | [Google Workspace](sso-google.md) |
| Okta | OpenID Connect | [Okta](sso-oidc.md#organization-sso-with-okta) |
| Another provider, for example Keycloak or ADFS | SAML | [SAML 2.0](sso-saml.md) |
| A rule that says "SAML only" | SAML | [SAML 2.0](sso-saml.md) |
| A server without internet access | SAML with a provider on your own network | [SAML 2.0](sso-saml.md) |
| No directory | Password with two-factor authentication | [Two-factor authentication](two-factor.md) |

{: .important }
Do your people already have a password in OpenCTEM? Then choose OpenID Connect. An account with a
password cannot use SAML yet. In the platform console, OpenID Connect is the choice
**OIDC (advanced)**. The cards **Microsoft Entra ID**, **Okta** and **Google Workspace** set up SAML.

## Add these when you need them

| You want | Add | What it does not do |
|---|---|---|
| People type their email and reach the right sign-in | [Verify the email domain](sign-up-and-invitations.md#verified-domains-and-just-in-time-provisioning) | It lets nobody in by itself |
| New colleagues join without an invitation | A verified domain and **Auto-provision users** | It never makes anyone an owner or administrator |
| Access ends as soon as somebody leaves | [SCIM](scim.md) | It does not sign anyone in |
| Nobody signs in with a password | [Require single sign-on](sso-entra-id.md#step-9-require-single-sign-on) | Owners keep an emergency way in |

## Social login is something else

The **Google**, **GitHub** and **Microsoft** buttons of [social login](social-login.md) serve the whole
installation. They prove who a person is. They add nobody to an organization, and they do not count as
the organization's single sign-on. Use them for convenience, not to control who works in your
organization.

## Which setup fits your installation?

| Installation | Recommended |
|---|---|
| One company, one organization | OpenID Connect for that organization. Give people the address `https://app.example.com/login?org=example`, or verify the email domain |
| Several organizations, same directory | Set up OpenID Connect once in each organization. The same app registration can serve all of them |
| Several organizations, different directories | Each organization has its own setup |
| You run OpenCTEM for customers | Each customer has its own organization, directory and setup |

A sign-in through one organization's directory counts only in that organization. Another organization
may ask the person to sign in again.

## Who does what

| Task | Who |
|---|---|
| Register OpenCTEM at the provider | Administrator of your directory |
| Enter the values and test them | Platform administrator, in the platform console |
| Approve the setup | Owner of the organization, in OpenCTEM |
| Link an existing account | Each person, once |

## Before you require single sign-on

1. Keep at least one owner with a password and two-factor authentication. Two such owners are better.
2. Ask everyone with a password to [link their account](sign-in-methods.md#link-your-organizations-sign-in-to-a-password-account).
3. Check the API keys and AI connections. Turning it on revokes them unless you choose to keep them.
4. Note the day the client secret or certificate expires.

See also [How organization sign-in works](organization-sign-in-flows.md).

---
title: Set up your organization's own sign-in
parent: Identity and access
nav_order: 0.7
description: How an owner or administrator of an organization connects Microsoft Entra ID or Google Workspace, tests it and turns it on without the platform administrator.
---

# Set up your organization's own sign-in
{: .no_toc }

From v0.38.7 an organization can connect its Microsoft Entra directory or Google Workspace itself, so that its people
sign in with their work accounts. An owner or administrator prepares and tests the connection; an owner turns it on.

For SAML, Okta or a setup done by the platform administrator, see
[Which sign-in should I use?](choose-sign-in.md)

1. TOC
{:toc}

## Before you start

- A platform administrator has allowed it under **Settings > Sign-in** in the
  [platform console](../console/settings.md#organization-sign-in). While it is off, you can read the settings but not change
  them.
- The installation has a public `https` address.
- Somebody can create an app in your Microsoft directory or Google organization.
- The owner has an authenticator app, or sets one up while turning the connection on.

## Step 1: Ask for the values

Open the **Sign-in** page in the settings of your organization and choose Microsoft or Google Workspace. The page shows your
**return address** and a ready message with every step for your directory administrator. Copy it and send it. When they
answer, paste the answer into the box: it fills the fields.

Never send the client secret by mail or chat. Share it through your company's password manager.

**Microsoft Entra**, in the Azure portal:

1. Register an app for a single tenant, with your return address as a **Web** redirect URI.
2. Under the token configuration add the optional ID token claims `email`, `auth_time` and `xms_edov`. Without `xms_edov`
   nobody can sign in. If it is not in the list, add it in the app's manifest
   ([example](sso-entra-id-oidc.md#step-2-add-the-claims-openctem-reads)).
3. Add the delegated Microsoft Graph permissions `email`, `openid` and `profile`, and nothing else.
4. Create a client secret and copy its value at once. Microsoft shows it only once.
5. Note the directory (tenant) ID and the application (client) ID.

**Google Workspace**, in Google Cloud:

1. Choose a project of your company's Google organization, with the audience set to internal.
2. Create a client of the type web application, with your return address as an authorized redirect URI. Add no scope other
   than `openid`, `email` and `profile`.
3. Copy the client secret at once. Google may need from 5 minutes to a few hours to apply the change.

Your company's Google domain is taken from the account that passes the test. A personal Google account fails it.

## Step 2: Test

Enter the values and start the test. A small window opens: sign in with your own work account. The test signs nobody in and
changes nothing. If it fails, the page says why. A secret made a moment ago can be refused for about a minute.

A test is valid for 7 days. After any change you test again. A setup nobody changes for 30 days is deleted.

## Step 3: Turn it on

An owner reviews the tested setup and turns it on with a code from their authenticator app, or sends it back. When it
replaces a connection, the review also shows the domains, the admission and the role that stay.

If you are the only owner and you sign in with the connection you are replacing, test with your own account first.

## Change or remove it

- **Replace the secret or the directory:** prepare a new setup, test it and turn it on. The connection that is on keeps
  working until then.
- **Remove it:** an owner disconnects it with a code. The page shows who is affected first.

Every step is in the audit log of the organization.

## When something goes wrong

| What you see | What to do |
|---|---|
| Nobody can sign in with Microsoft | Check that `xms_edov` is in the token configuration. |
| The return address is not accepted | It must match exactly, including `https` and no extra slash. |
| The secret expired | Prepare a new setup with a new secret. If nobody can sign in any more, ask your platform administrator. |
| You can read the settings but not change them | Ask your platform administrator to allow it. |

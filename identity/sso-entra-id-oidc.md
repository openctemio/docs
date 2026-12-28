---
title: Microsoft Entra ID, step by step
parent: Identity and access
nav_order: 5.5
---

# Sign in with Microsoft, step by step
{: .no_toc }

This guide sets up **Sign in with Microsoft** for one organization whose members already have an
OpenCTEM account with a password. It uses OpenID Connect (OIDC) and starts from nothing. For SAML and
the full reference, see [Single sign-on with Microsoft Entra ID](sso-entra-id.md).

You do steps 1 to 6 once for the organization. Step 7 is done once by each member who has a password.

1. TOC
{:toc}

## What you need

| Where | Right |
|---|---|
| Microsoft Entra ID | May create app registrations, for example **Application Developer** |
| OpenCTEM platform console | **Platform owner**, see [Roles and elevation](../console/index.md#roles-and-elevation) |
| The organization in OpenCTEM | **Owner**, with two-factor authentication on |

One person can hold all three. `app.example.com` below stands for the address where you open OpenCTEM,
and `example` for the short name of your organization.

{: .note }
Keep password sign-in working while you do this. Do not turn on **Require single sign-on** before step 8
has worked.

## Step 1: Register OpenCTEM in Entra

1. Open the [Microsoft Entra admin center](https://entra.microsoft.com) and go to
   **App registrations > New registration**.
2. **Name**: `OpenCTEM`.
3. **Supported account types**: **Accounts in this organizational directory only**.
4. **Redirect URI**: choose the platform **Web** and enter this address with your own host name:

   ```text
   https://app.example.com/auth/sso/callback/entra_id
   ```

5. Click **Register**.
6. On the **Overview** page, copy two values. You need them in step 4:
   - **Application (client) ID**
   - **Directory (tenant) ID**

## Step 2: Add the claims OpenCTEM reads

1. In the same app, open **Token configuration > Add optional claim**.
2. Choose the token type **ID**.
3. Select `email` and `auth_time`, and add `xms_edov`. If the list does not offer `xms_edov`, open
   **Manifest** and add it under `optionalClaims`, `idToken`:

   ```json
   "optionalClaims": {
     "idToken": [
       { "name": "email", "essential": false },
       { "name": "xms_edov", "essential": false },
       { "name": "auth_time", "essential": false }
     ]
   }
   ```

4. If Entra offers to turn on the Microsoft Graph `email` permission, accept.
5. Open **API permissions** and check that the delegated Microsoft Graph permissions `openid`,
   `email`, `profile` and `User.Read` are there.

| Claim | Why |
|---|---|
| `email` | The address of the person. Sign-in is refused without it. |
| `xms_edov` | Tells OpenCTEM that Entra has verified the domain of that address. Sign-in is refused without it. |
| `auth_time` | Proves that the person has just signed in. Linking an account in step 7 needs it. |

Each person also needs an address in Entra: **Users**, the person, **Edit properties > Contact
information > Email**. An empty **Email** is the most common reason for a refused sign-in.

## Step 3: Create the client secret

1. In the same app, open **Certificates & secrets > Client secrets > New client secret**.
2. **Description**: for example `OpenCTEM`. **Expires**: choose a period and note the end date. Sign-in
   with Microsoft stops on that day if the secret is not replaced.
3. Click **Add**.
4. Copy the column **Value** at once. Entra shows it only now. Do not copy **Secret ID**, which is a
   different value and does not work.

Paste the value only into OpenCTEM. Do not send it by chat or e-mail.

## Step 4: Enter the values in the platform console

1. Open the platform console, **Customers > Organizations**, your organization, tab
   **Single sign-on**.
2. Click **Elevate**, choose the role **Platform owner**, give a reason and enter your authenticator
   code.
3. Under **Which identity provider does the organization use?** choose **OIDC (advanced)**.

   Do not choose the card **Microsoft Entra ID** here. It sets up SAML, which an account with a password
   cannot use yet.
4. In the first step, click the row **Microsoft Entra ID** to open the form and fill it in:

   | Field | Value |
   |---|---|
   | **Display name** | `Microsoft`. The button then reads **Sign in with Microsoft**. |
   | **Directory ID or domain** | The Directory (tenant) ID from step 1 |
   | **Client ID** | The Application (client) ID from step 1 |
   | **Client secret** | The **Value** from step 3 |
   | **Allowed email domains** | Leave empty |
   | **Auto-provision users** | Off, so that only people who are already members can sign in |

5. Click **Test sign-in**. A Microsoft window opens. If nothing opens, allow pop-ups for the console.
   Sign in with an account that has an **Email** in Entra.
6. Close the window and read the result below the button. **Signed in as** and your address means it
   works. The test saves nothing and signs nobody in.

   The extra line "The domain ... is not verified yet." is not an error here. It means that new people
   cannot join by themselves. Members can still link their account in step 7.
7. Click **Configure**.

If the organization has an owner, the change now waits for approval. Until then the row
**Microsoft Entra ID** still reads **Not set up**. You do not have to enter anything again.

## Step 5: Approve the change as the organization owner

1. Open OpenCTEM itself, `https://app.example.com`, not the console. Sign in as an owner of the
   organization.
2. Open **Organization settings > Sign-in and oversight > Sign-in**, tab **Joining**.
3. Under **SSO changes**, open **Proposed configuration** and compare the client ID and the directory ID
   with step 1.
4. Click **Approve** and confirm with your authenticator code.

A change that nobody approves expires after 7 days. Then save it again in the console.

## Step 6: Show the button on the general sign-in page

The button is always on the organization's own sign-in address:

```text
https://app.example.com/login?org=example
```

The general page `https://app.example.com/login` serves every organization, so it does not know which
button to show. To make it appear there as soon as a person types their email, verify the email domain:

1. In the console, on the tab **Single sign-on**, open **Verify the email domain** and click
   **Add domain**.
2. Enter the domain of your members' addresses, for example `example.com`.
3. At your DNS provider, add the TXT record that the dialog shows. If a record with the same name
   exists, keep it and add this one next to it.
4. Wait a few minutes and click **Verify now**.

People whose OpenCTEM address is on another domain, for example a personal mailbox, use the
organization's own address above.

With **Auto-provision users** off, verifying the domain lets nobody new in.

## Step 7: Each member links their account once

OpenCTEM does not join a Microsoft account to an existing password account by itself, even when the
addresses are the same. Otherwise someone else's Microsoft account could take over yours. Each member
does this once:

1. Sign in with email and password.
2. Open **Account > Security** and find **Organization sign-in**.
3. Click **Link** next to the organization.
4. Confirm with the code from your authenticator app, or with your password if two-factor
   authentication is off.
5. Sign in at Microsoft. The Microsoft address may differ from your OpenCTEM address.
6. You return to OpenCTEM and see **Linked** with the date.

{: .warning }
From now on, whoever can sign in to that Microsoft account can open your OpenCTEM account. Protect it
with a strong password and two-factor authentication. Linking signs you out on your other devices.

## Step 8: Try it

1. Open a private browser window and go to `https://app.example.com/login?org=example`.
2. Click **Sign in with Microsoft**.
3. You land in the organization without typing a password.

Your password still works. Making Microsoft the only way in is a separate choice, see
[Require single sign-on](sso-entra-id.md#step-9-require-single-sign-on).

{: .note }
In v0.37.0 the page can stay on **Loading...** after you sign in at the provider with OpenID Connect.
You are signed in: open `https://<app>/auth/continue` in the same browser. A fix is on the way.

## If something goes wrong

| You see | Do this |
|---|---|
| "You do not have access to this organization. Contact your administrator." | The Microsoft account is not linked yet. Sign in with your password and do step 7. If you have no account, ask for an [invitation](sign-up-and-invitations.md). |
| No Microsoft button on the sign-in page | Open the address with `?org=`, or do step 6. Check that the owner approved the change (step 5). |
| The row still reads **Not set up** | The change waits for the owner. Do step 5 and reload the page. |
| "The e-mail address is not proven. Add the optional claim xms_edov to the ID token." | First check that the person has an **Email** in Entra. Entra leaves the claim out when the address is empty. Then check step 2. |
| "Your identity provider has not verified your email address." | The same cause, seen while signing in or linking. |
| `AADSTS50011` | The redirect URI in Entra is not exactly the one in step 1. |
| `AADSTS7000215` | The client secret is wrong. Often the **Secret ID** was copied instead of the **Value**. Create a new secret. |
| `AADSTS50105` | Entra allows only assigned people. Add the person under **Enterprise applications > OpenCTEM > Users and groups**. |
| The form shows metadata and certificates | You are in the SAML setup. Go back and choose **OIDC (advanced)**. |

## Later: replace the client secret

1. Before the end date, create a second secret in Entra as in step 3.
2. In the console, open the same form, paste the new value into **Client secret**, click
   **Test sign-in**, then **Save changes**.
3. Have the owner approve it as in step 5.
4. Sign in once with Microsoft. When it works, delete the old secret in Entra.

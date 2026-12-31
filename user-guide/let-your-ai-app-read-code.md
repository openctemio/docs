---
title: Let your AI application read the source code
parent: User guide
nav_order: 12.2
description: Sign in to Git so that your AI application can read the repository behind a code or secret finding. Browser sign-in first, a read-only token as the other way, how to check and how to remove it.
---

# Let your AI application read the source code
{: .no_toc }

Your AI application needs to read the repository to judge a code finding or a leaked secret.
This page is for you, on your own computer or on a server where the application runs.

1. TOC
{:toc}

## First: scan again

Scanning the repository again with the current CI runner or sensor is often enough, because it sends
the code lines. A finding from an older scan may have none. Scan again first, then ask the
application to check the finding.

For a leaked secret, prefer this to opening the repository: a line the application reads there holds
the value, and the application and its model provider see it.

Set up access below when the application still says that it needs more of the code.

## When you need it, and what you get

| With the repository | Without it |
|---|---|
| The application reads the line of the finding and the code around it, then says real, not real or what is still open. | Many code and secret findings end as "not enough data". |

- OpenCTEM does not get your code or your sign-in. The sign-in stays with Git on your machine.
- The AI application and its model provider do see the lines the application reads.
- An application that runs commands as you can use the sign-ins Git has stored. Sign in with no more
  rights than you are ready to lend it.
- Tell it to read only: no push and no change in the repository while it checks findings.

## Quickest: a folder that already has the repository

Start the application in the folder where the repository is cloned, or name that folder to it. It can
read the commits that are on the machine without any new sign-in. To get a newer commit, or a
repository that is not there yet, the machine needs a sign-in.

## Which sign-in

| Where | Use | Why |
|---|---|---|
| Your own computer | [Browser sign-in](#sign-in-with-the-browser) | Fewest steps. It usually gives your full rights, writing included, and lasts until you sign out. |
| A shared computer, a server, or a long run nobody watches | [Read-only token](#use-a-read-only-token) | More steps. It reads only, and it ends on the date you set. |

Do these steps in your own terminal, not in the conversation with the AI.

## Sign in with the browser

In the commands, `git.example.com` stands for your server and
`https://git.example.com/team/app.git` for the address of your repository.

### GitHub

Install [GitHub CLI](https://cli.github.com/), then:

```bash
gh auth login
gh auth setup-git
```

Choose your GitHub server and HTTPS, then sign in in the browser with the one-time code that is shown.
The second command makes GitHub CLI the helper Git asks for the sign-in. GitHub CLI keeps the
sign-in in the credential store of the system, or in a plain text file when there is none.

### GitLab, including your own GitLab server

Install [GitLab CLI](https://gitlab.com/gitlab-org/cli) 1.125 or later and check it with
`glab --version`. The package of your Linux system can be much older: then `glab` answers
`unknown flag: --web`. Take the package from the
[releases of GitLab CLI](https://gitlab.com/gitlab-org/cli/-/releases) instead, for example
`sudo apt install ./glab_VERSION_linux_amd64.deb` on Ubuntu and Debian.

Then run one of these. Use `gitlab.com` as the host name for GitLab.com.

```bash
# a computer with a browser
glab auth login --hostname git.example.com --web --setup-git-credential-helper

# a server without a browser (GitLab 17.9 or later)
glab auth login --hostname git.example.com --device --setup-git-credential-helper
```

GitLab CLI then gives Git the sign-in and renews it by itself. Its access is wide: it asks for the
scopes `api` and `write_repository`, which read and write. It keeps the sign-in in the keychain or
keyring of the system, or in a plain text file when there is none.

GitLab.com needs no setup. Your own GitLab 19.7 or later has the application for GitLab CLI built in.
An older server, or one where it was removed, needs one from your administrator. Send this:

> Please create an OAuth application for GitLab CLI (`glab`) on our GitLab, so that I can sign in.
>
> - Redirect URI: `http://localhost:7171/auth/redirect`
> - Confidential: not selected
> - Scopes: `openid`, `profile`, `read_user`, `write_repository`, `api`
> - Device authorization grant: turned on (for servers without a browser, GitLab 17.9 or later)
>
> Then send me the Application ID. I do not need the secret.

An administrator creates it for the whole server in the Admin area, under Applications. With the
Application ID, run this once, then sign in as above:

```bash
glab config set client_id YOUR_APPLICATION_ID --host git.example.com
```

### Azure DevOps and Bitbucket

Use [Git Credential Manager](https://github.com/git-ecosystem/git-credential-manager). Git for
Windows includes it. On macOS and Linux,
[install it](https://github.com/git-ecosystem/git-credential-manager/blob/main/docs/install.md); on
Linux also [choose where it keeps sign-ins](https://github.com/git-ecosystem/git-credential-manager/blob/main/docs/credstores.md).
Then run this and sign in in the browser window that opens:

```bash
git ls-remote https://git.example.com/team/app.git
```

The sign-in can write: for Bitbucket Cloud, Git Credential Manager asks for repository write access,
and for Azure DevOps it uses the rights of your account. On a server without a browser, Azure DevOps
can show a code to enter on another device
(`git config --global credential.msauthFlow devicecode`); for Bitbucket use a token.

## Use a read-only token

Make a token that can only read, only the repositories you need, and ends soon (a few days).

| Provider | Where to make it | Give it | User name Git asks for |
|---|---|---|---|
| [GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens) | Settings, Developer settings, Personal access tokens, Fine-grained tokens | The repositories; repository permission Contents, Read-only. An organization may have to approve it. | Your GitHub user name |
| [GitLab](https://docs.gitlab.com/user/profile/personal_access_tokens/), including your own | Edit profile, Access, Personal access tokens | Scope `read_repository` | Any text, not empty |
| [Bitbucket Cloud](https://support.atlassian.com/bitbucket-cloud/docs/create-an-api-token/) | Account settings, Security, Create API token with scopes, app Bitbucket | Scope `read:repository:bitbucket` | `x-bitbucket-api-token-auth` |
| [Azure DevOps](https://learn.microsoft.com/en-us/azure/devops/organizations/accounts/use-personal-access-tokens-to-authenticate) | User settings, Personal access tokens, New Token, one organization | Scope Code (Read) | Any text, not empty |

Azure DevOps recommends Git Credential Manager over tokens.

Then tell Git where to keep the token, for that server only, and enter it once. Git asks for the user
name and then the password: paste the token as the password.

**macOS** (keychain):

```bash
git config --global --replace-all credential.https://git.example.com.helper ""
git config --global --add credential.https://git.example.com.helper osxkeychain
git ls-remote https://git.example.com/team/app.git
```

**Windows**: Git for Windows has Git Credential Manager, which keeps sign-ins in Windows Credential
Manager. Run the `git ls-remote` command and enter the token in the window that opens.

**Linux desktop**: as for macOS, with `libsecret` in place of `osxkeychain` when your Git has that
helper, or `manager` when you installed Git Credential Manager.

**Linux server without a desktop**: as for macOS, with `store` in place of `osxkeychain`. `store`
keeps the token **as plain text** in `~/.git-credentials` (file mode 600, so other users cannot read
it, but any program that runs as you can). Use a short lifetime and revoke the token afterwards.

The empty first value stops other helpers on the machine from being used for this server. Do not use
the `cache` helper for a long run: it forgets the sign-in after its time limit (15 minutes unless it
was set longer), and the run stops finding the repository halfway.

### SSH keys instead

If you already reach the repository with an SSH key, nothing else is needed. A key on your account
has your rights, writing included. For a server, GitHub and GitLab also have deploy keys, which
belong to one repository and can be read-only:
[GitHub](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys),
[GitLab](https://docs.gitlab.com/user/project/deploy_keys/).

## Check that it works

Run this, or ask your AI application to run it. It never asks a question:

```bash
GIT_TERMINAL_PROMPT=0 GCM_INTERACTIVE=never git ls-remote https://git.example.com/team/app.git
```

In Windows PowerShell, set `$env:GIT_TERMINAL_PROMPT=0` and `$env:GCM_INTERACTIVE="never"` first,
then run `git ls-remote`. A list of branches means it works.

| Git says | It means | Do |
|---|---|---|
| `could not read Username` | The server answered. There is no sign-in. GitHub says this also for a wrong address. | Sign in, as above. |
| `Authentication failed` | The token is wrong, expired or revoked. Git removes it from the helper. | Make a new one and enter it again. |
| `not found` | The sign-in has no right to this repository, or the address is wrong. | Check the address and the token's repositories. |
| `Permission denied (publickey)` | SSH: the server does not accept your key. | Add the key to your account or use HTTPS. |
| `Could not resolve host`, `Failed to connect`, timed out | The network, not the sign-in. | Check the address, the VPN and the proxy. |

If it works in your terminal but not in the application, the application may run commands in a
sandbox that cannot reach the keychain. See its documentation.

## An application without a terminal

A chat application such as the Claude or ChatGPT app cannot run Git. Use its own connector for your Git
provider, when your organization allows it. Otherwise it works from the lines OpenCTEM sends, when
[details of findings are allowed](what-your-ai-app-can-do.md#details-and-evidence-of-findings).

## Afterwards

| You signed in with | End it |
|---|---|
| GitHub CLI | `gh auth logout` removes the sign-in and revokes its token. |
| GitLab CLI | `glab auth logout --hostname git.example.com` removes it from the machine. Also revoke it on GitLab: Edit profile, Access, Applications, Authorized applications. |
| Git Credential Manager | Remove the entry (below). For Azure DevOps a Microsoft sign-in can also stay in the cache that Microsoft developer tools share. |
| A token | Revoke the token where you made it, then remove the entry (below). |
| An SSH or deploy key | Delete the key where you added it. |

To remove the stored entry on macOS or Linux:

```bash
printf 'protocol=https\nhost=git.example.com\n\n' | git credential reject
git config --global --unset-all credential.https://git.example.com.helper
```

On Windows, remove the entry for the server in Windows Credential Manager.

## Never

- Never paste a token or a password into the conversation with the AI.
- Never write one into a ticket, a comment or a message.
- Never put one in the address of the repository (`https://TOKEN@...`): it ends up in files and logs.

## Related

- [Connect an AI assistant (MCP)](12-connect-an-ai-assistant.md)
- [Work with your own AI agent](work-with-your-ai-agent.md)
- [What your AI app can do](what-your-ai-app-can-do.md)

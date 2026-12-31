---
title: AI assistants and data access
parent: Who can see and do what
grand_parent: Identity and access
nav_order: 5
---

# Outside AI apps (MCP) and data access

An AI assistant connected through the sign-in flow acts as **you**, with a delegated connection. It
never gets more than you can do, and for data it gets less than the console gives an owner or
administrator.

## What an assistant sees

- **Only the assets your teams give you.** In the console, an owner or administrator sees every
  asset. An assistant connected as the same person reads only the assets your teams, scope rules
  and direct grants allow, the same as an API key does. An administrator's bypass never applies to
  an assistant.
- **Your permissions still apply.** The assistant has no permission you lack, and it loses one the
  moment you lose it.
- **A part you may not read says so.** For example, an asset answer shows "no access" for
  findings. It does not mean there are none.
- **You must be allowed to use AI.** An application, and an API key on the MCP server, works
  only while its person is on the list of
  [who can use AI](../../user-guide/12-connect-an-ai-assistant.md#before-the-first-connection-who-can-use-ai).
  The key of a service account counts by the person who created the account.
- **Texts and evidence stay out unless allowed.** An administrator and you can let a
  verified application, or from v0.38.3 a terminal sign-in, read the [details of findings](../../user-guide/what-your-ai-app-can-do.md#details-and-evidence-of-findings).
- **The connection ends with your membership.** If you are suspended or removed, connect again
  after your access is restored.
- **If it may read nothing, it sees nothing.** This is so for a person in no team without full data access, an API key
  of such a person, and a connection made before v0.38.3 that was not widened: the tools return empty lists even though the console
  can show assets to an owner. Nothing is broken: the data scope is empty.

Such empty results carry a notice (since v0.16.0): the tools that list assets, findings, finding
statistics and active vulnerabilities return a `scope_notice` saying that your data scope covers 0
assets and to ask an owner for access, so the assistant can tell you instead of reporting "no
findings". `about_connection` also says how many assets the connection sees, and the
**Connect** tab says it before you connect.

## Fix an empty result

Add the person to a team that owns the assets they want the assistant to read (see
[Roles, teams and what members can see](roles-teams-and-data.md#a-member-in-no-team-sees-no-assets)).
The connection picks the change up on its next request.

## A connection reads what its person reads

From v0.38.3 a connection made in the browser or with a code reads what its person may read, checked at every request. An
owner, an administrator or a role with full data access reads all organization data through it, and loses that with the
role. Private bug-bounty programs and pentest campaigns stay as for the person in the console, and the organization's AI
policy and highest TLP still apply. A connection made earlier reads only the person's own data until they choose **Read
everything I may read**. API keys keep the data of the person's teams and scope rules. See
[What a connection reads](../../user-guide/12-connect-an-ai-assistant.md#what-a-connection-reads).

On v0.16.0 to v0.38.2 a connection reads the person's own data, and a person with full data access can allow all
organization data for one connection on the consent screen.

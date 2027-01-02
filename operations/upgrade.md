---
title: Upgrading
parent: Operations
nav_order: 1
---

# Upgrading
{: .no_toc }

See how it works: [Upgrade and migrations](../how-it-works/operations/upgrade-migrations.md).

The general procedure for moving an installation to a newer release. A release
with breaking changes has its own upgrade guide; read it first.

1. TOC
{:toc}

---

## Every change of a release

The pages below list every change of each recent platform release, upgrade notes first. They are
generated from the release's changelog entries when this site is built, so they appear with the
release.

| Release | Changes since | Entries |
|---|---|---|
{% for r in site.data.releases %}| [{{ r.version }}]({{ r.page | relative_url }}) | {{ r.previous }} | {{ r.changes }} |
{% endfor %}

Which sensor, SDK, CI runner and chart releases go with the current platform release:
[Versioning and releases](versioning.md#current-releases-and-compatibility).

## From v0.38.6 to v0.38.7

No setting has to change. Back up first. Take the Compose files and the images from the same release. The `migrate` step
adds tables, columns and indexes and rewrites no findings. Several indexes are built while the tables stay in use, which
can take some minutes on a large installation. The API does not need to stop, but the migrations must be finished before
the new server starts: without the new table `sign_in_doors` it refuses every password sign-in. The bundled PostgreSQL
restarts once. If you come from v0.38.5 or older, install v0.38.7 directly and read the sections below too.

### Check before you upgrade

| If you | Do this |
|---|---|
| saved an outbound proxy with a password, and changed `APP_ENCRYPTION_KEY` since | Run `server doctor`. When the password cannot be read, the connections that use the proxy are now held instead of going out another way. Enter the password again. |
| reach the internet through a proxy on a server that cannot resolve names itself, and use AWS hosts other than Amazon S3 | Add them to the list under [Outbound connections](../console/settings.md#outbound-connections). |
| installed from [program files](../install/binaries.md) | Check that no OpenCTEM account has id 999, which the sensor container uses. New accounts get the ids 971 to 974; an account that exists keeps its id. |
| have compensating controls | Priorities stay as they are for 30 days. Owners and administrators get a notice with the number of findings that move up afterwards. |
| use one Tenable.sc connector of the platform for several organizations | It now serves one organization. With several, it stays off until a platform owner [names one](../sensors/connector-tenable.md#name-the-organization). |
| search the audit log for `fixer` or `fix_lead`, or compare role keys in a script | The keys are now `remediator` and `remediation_lead`. Requests may still send the old ones. Entries written before the upgrade keep the old keys, so a search needs both. |
| compare the names of AI permissions in a script | They now start with `ai:` ([list](../identity/roles-and-permissions.md#ai-permission-names)). The old names are still accepted. |
| read `actor_email` on timeline entries or `author_email` on comments | Use the name fields. Both are gone. |
| read `open` from the MCP tool `finding_stats`, or `findings_total` from `get_program_figures` | `open` is now an object. `findings_total` is no longer sent there. |
| compare the reasons of `check_scope` | `not_decided` replaces `no_scope_entry`; an excluded target answers `excluded`. |
| list sensors over the API and expect revoked ones | Ask for `status=revoked`. |
| read `check` from `GET /api/v1/integrations/edge-links/{id}` | It is no longer returned. Take the digits from the log of the outside host. |
| import assets from CSV files over 25,000 rows | Split the files. |

### After the upgrade

| What behaves differently | What to do |
|---|---|
| Open findings count the findings to act on. Informational findings and findings held for a check are counted apart. | Nothing. No finding is closed or deleted. A note in the web app explains it for 30 days. |
| The attack surface grade is at most C while a critical exposure is open, and at most B while a high one is. Exposures in progress count too. | Expect a lower grade without any change in your assets. [How the grade works](../how-it-works/attack-surface/posture-grade.md). |
| The attack surface overview counts every exposure type, on attributed assets only. | Expect other numbers. Exposures on assets waiting for review are shown apart. |
| A finding is overdue from the moment its deadline passes, in the organization's time zone. | Nothing. Overdue findings now also give one notice a day in the app. |
| A finding matched only on refused requests (401, 403, 429 or 503) is **Held for a check**. | Check the held findings. A daily job applies this once to stored findings that are new and were never confirmed. |
| A finding that several tools report closes only when none of them sees it any more. | Nothing. Such a finding can close later than before. |
| A retest answered with a refusal waits in **Ready to close**. | Decide it there. |
| An exception that fits every finding is refused. Existing ones stay and are marked **Covers everything**. | Replace them by exceptions that name a rule, a path or an asset. |
| The defaults for AI applications are 1,000 fix reports and re-checks an hour and 50,000 changes a day for each application and person. | An administrator can change them under **Settings > AI > When AI has to ask**, **Change limits**. |
| A policy for AI applications that lists a wide permission also allows the narrower ones inside it. | If you allow only some permissions, check the list. To stop everyday work, untick **Make changes you may make yourself** too. |
| Root domains get a port scan every 7 days and a web check every 3 days. | Nothing. Every scan limit applies as before. |
| A CI scan that finds new secrets sends one notice with the count, not one task for each secret. | Add **CI new secrets** to channels with an event list of their own. |
| New channels also deliver the events for an offline sensor and for a deadline that comes near. | Channels with an event list you edited keep it: add the two events if you want them. |
| The platform sets the least scan approval and no longer a lower one than the organization chose. | An organization that was kept off against its owner's choice stays off for 14 more days. Its owners are told and can apply the choice at once. |
| Organization owners can set up their own Microsoft or Google sign-in, if you allow it. | A platform administrator answers the question on **Settings > Sign-in** in the platform console. Nothing changes until then. |
| A finding can say whether it was seen from inside the network or from the internet. | Open each existing sensor and choose **Set where it stands**. |
| **Disable** and **Revoke access** of a sensor are now **Pause** and **Remove**. | Nothing. Removed sensors are listed under the status filter **Removed**. |
| The menu of the platform console is grouped by task, with clearer names. | See [Find your way](../console/index.md#find-your-way). Old addresses redirect. |

Two server commands correct figures of the past. Both only preview until you tell them to write, and both can be undone:
`sla-correct` restores deadlines that a fault in an old version moved earlier, and `open-work-recount` splits past open
counts into work and informational findings.

### Before you go back to v0.38.6

- Start the old server first, then run the down migrations.
- Do not go back after somebody set up an authenticator for one organization only, or remove those authenticators first.
- Paused sensors take work again under v0.38.6. Disable the ones that must stay quiet first.
- v0.38.6 connects without the saved proxy when its password cannot be read.

## From v0.38.4 to v0.38.6

There is no v0.38.5 to install: it was tagged but never published, and v0.38.6 holds its content.

No setting has to change. Back up first. The `migrate` step makes nine small changes to the database that do not block
writes, and the API does not need to stop for them. Take the Compose file and the images from the same release. If you come
from v0.38.3 or older, install v0.38.6 directly and read the sections below too.

### Known issue

On Docker Compose, `./openctem relay-command` ends with "Address already in use" while OpenCTEM is running.
[v0.38.7](#from-v0386-to-v0387) fixes it. On v0.38.6 use [this command](feed-relay-guide.md#compose-relay-command) instead.

### Check before you upgrade

| If you | Do this |
|---|---|
| have a change of an AI application waiting for your confirmation | Confirm it before the upgrade, or let the application ask again afterwards. |
| call `POST /api/v1/ci/code-scanning/repositories/{id}/baseline` from a script | It now answers 409 where it answered 202, because nothing ran such a scan. Run a pipeline on the default branch instead. |
| run more than one API instance | Finish the update of every instance before you use the new lock that turns an organization's sign-in off. |

### After the upgrade

| What behaves differently | What to do |
|---|---|
| A relay sensor for vulnerability data is recognised from its next heartbeat. | If its token expired more than 24 hours before that, tick it under **Feed delivery** and save. |
| The `feed.relay@1` row some installations added by hand is no longer needed. | You can delete it (below). It does no harm if it stays. |
| Where a change of an AI application waits for you, **Confirm** carries it out. At most 10 changes of one application wait at a time. | Nothing. You no longer tell the application to call again. |
| An AI application can change up to 200 findings in one call. Status changes, comments and asking for an approval no longer count against the 100 changes an hour and 500 a day. | Nothing. Every other change keeps those limits. |
| Code beside a leaked secret is masked as strictly as the secret itself, also in tickets and for AI applications. | Nothing. Some lines now say `[line hidden]`. |
| Machines that report no name of their own get their own asset. | Expect more assets after the next reports. |
| Some SLA deadlines are counted again. | Expect breach notices for findings that were missed until now. |
| `backup.sh` run by a user other than root no longer reports a complete backup as "FAILED". | On an existing installation, run the `sudo chown` command it prints, once. |

To delete the row, run this on the server. Replace `openctem-postgres-1` if your database container has another name:

```bash
echo "DELETE FROM capabilities WHERE name='feed.relay@1' AND tenant_id IS NULL;" \
  | docker exec -i openctem-postgres-1 sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1'
```

## From v0.38.3 to v0.38.4

No new required setting. Back up first. The `migrate` step makes fifteen changes to the database, and the API does not
need to stop for them. Do not stop the migration while it runs. Take the Compose file and the images from the same release.
If you come from v0.38.2 or older, install v0.38.4 directly and read the sections below too.

What the changes do:

1. A finding can name a reviewer beside the person who fixes it (three empty columns and one index on findings).
2. The package list of a host keeps the time it was read.
3. The search of the audit log gets a new index, and the old one is dropped. About 25 seconds and 11 MB for a million
   entries; the log stays in use.
4. A connected AI application's connection records how it makes changes.
5. An organization on its own AI key counts its tokens apart. The tokens it used this month are copied to the new count.
6. A sensor report left unfinished keeps the time it was found.
7. One platform setting about who sets up sign-in, without effect yet.

### Known issues

[v0.38.6](#from-v0384-to-v0386) fixes the second and the third. With an outside database, its pgBackRest overlay no
longer starts and says why.

The pgBackRest overlay backs up only the bundled PostgreSQL. With `DB_HOST` naming another database, use `backup.sh`.

Asking to join an organization by e-mail domain still fails when the domain asks for approval and gives the role
**Remediator**, as in v0.38.3. Let the person join as **Viewer** or **Member**, then change their role on the **Members**
page.

A relay sensor for vulnerability data registers, but the platform does not recognise that it can relay, as in v0.38.3.
**Feed delivery** says "it does not report that it can relay" and does not offer the sensor. Until this is fixed, a server
without internet access can load the data from
[a mirror on your network](vulnerability-feed-setup.md#option-2-set-a-mirror) or, on Docker Compose, from
[a bundle directory](vulnerability-feed-setup.md#option-3-provide-a-bundle-directory).

To use the relay sensor now, add the missing capability on the server. Replace `openctem-postgres-1` if your database
container has another name:

```bash
echo "INSERT INTO capabilities (name, display_name, description, category, is_builtin) VALUES ('feed.relay@1','Feed relay','Relays the signed feeds','platform',true) ON CONFLICT DO NOTHING;" \
  | docker exec -i openctem-postgres-1 sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1'
```

1. Within a minute the sensor is offered under **Feed delivery**. Tick it, choose **Relay** and save.
2. Restart the relay sensor's container. Otherwise it can wait up to 15 minutes before it asks again.
3. The first full import takes about 20 to 45 minutes.

Keep this row until you run a release that fixes the fault. Removing it earlier stops the relay.

### Check before you upgrade

| If you | Do this |
|---|---|
| have a database outside the Compose stack (`DB_HOST`) | Take a backup with `pg_dump` or your provider's snapshots before you upgrade: backups `backup.sh` took until now hold no data. Take a new one with `backup.sh` afterwards. |
| run `backup.sh` as a user other than root | If it ends "FAILED" with a complete backup, `server/deploy/backup-status` belongs to root. Give the folder to that user with `sudo chown`. |
| want AI applications to ask before they change anything | Choose **Ask before every change** under [When AI has to ask](../user-guide/12-connect-an-ai-assistant.md#when-ai-has-to-ask). From this release the default makes changes at once, for connections that already exist too. |
| rely on the platform's monthly token limit to cap the spend of your own AI key | Set your own stop under **Settings > AI > AI settings**, tab **Limits and data**, right after the upgrade. |
| collect the organization's audit log with a program | A platform administrator's entries now carry `platform-admin` as `actor_email`, and no `actor_id` or address. |
| read the export of compliance controls with a script | A control nobody assessed is now **Not assessed**, with an empty priority. |

### After the upgrade

| What behaves differently | What to do |
|---|---|
| A connected AI application makes the changes its person may make [at once](../user-guide/what-your-ai-app-can-do.md#when-it-asks-you-first). Deleting and widening the scan scope still ask; approving, secrets and administration stay out of reach. | Each person can switch on **Ask before each change** for an application. |
| Skills for AI applications are added [by name](../user-guide/12-connect-an-ai-assistant.md#skills) and updated from there. | People who installed them from the zip file can add them by name. |
| Organization dashboards name in their lists only what the reader can open. Totals are unchanged. | Nothing. |
| On dashboards, a reader who sees only part of the data gets named groups of 1 to 4 under **Other**. | Nothing. |
| Sensor reports left unfinished more than 30 days ago are marked lost at the first start. Their data is kept 30 more days. | The `migrate` step says how many there are. |

### Before you go back to v0.38.3

Going back does not undo the database changes: start v0.38.3 without its `db-check` and `migrate` steps, as under
[Rollback](#rollback). Connections keep working, and the older server asks before a reported fix and a change of status
again.

## From v0.38.2 to v0.38.3

No new required setting. Back up first. The `migrate` step makes six changes to the database, and the API does not need to
stop for them. Do not stop the migration while it runs. The Compose stack has a new one-shot job, `db-check`: take the
Compose file and the images from the same release. If you come from v0.38.1 or older, install v0.38.3 directly and read the
sections below too.

What the six changes do:

1. Imports of large package lists check one link between packages faster. No table changes.
2. Four permissions for the care of AI, given to the built-in Owner and Administrator roles.
3. The Member role can read approved AI knowledge.
4. A run log counts the checks a sensor could not send.
5. A retest can say that its check was not sent.
6. A connected AI application can read what its person reads. Connections that exist are not changed.

### Known issue

Asking to join an organization by e-mail domain fails when the domain asks for approval and gives the role
**Remediator**. Approving a join request as Remediator fails too. Let the person join as **Viewer** or **Member**, then
change their role on the **Members** page.

### Check before you upgrade

| If you | Do this |
|---|---|
| have a database outside the Compose stack (`DB_HOST`) | `backup.sh` saves only the database that comes with the Compose file. Back yours up with `pg_dump` or your provider's snapshots. See [Backup and restore](backup-restore.md). |
| run `least-privilege-roles.sql` by hand (Helm, an external database) | Run `openctem-migrate check` first. It refuses a database of a newer release and changes nothing. |
| have AI knowledge folders that are open to the whole organization | Members can read their approved texts after the upgrade. Check them, or limit them to teams. |
| sign people in without a password or an authenticator code, with Google Workspace | Turn on the authenticator code for those accounts: a sensitive action now needs a sign-in asked for in the last 10 minutes, and Google does not ask again on request. |
| have a domain flagged **Claim conflict** | Its people who are not yet linked to their account can be refused until the administrator removes the wrong claim. |
| change a service account's role with `PATCH /api/v1/tenants/{tenant}/members/{id}` | The call now answers 400. Change it under **Settings > People > Service accounts**. |

### After the upgrade

| What behaves differently | What to do |
|---|---|
| A new [AI connection](../user-guide/12-connect-an-ai-assistant.md#what-a-connection-reads) reads what its person reads. A connection made earlier reads as before. | To widen an older one, choose **Read everything I may read** under **My connected AI apps**. |
| Finding details can reach applications signed in with a code from a terminal, when the organization allows details and the person ticks them. | People who are connected already [connect again](../user-guide/12-connect-an-ai-assistant.md#details-and-evidence-of-findings) and tick the box. |
| A finding stays open when its check [was not sent or got no answer](../user-guide/closing-findings.md#a-check-without-a-result). | Update your sensors to v0.46.0 or later, which reports checks that got no answer. The bundled sensor of this release is v0.45.0: set `SENSOR_VERSION={{ site.data.versions.sensor }}` in `.env` to move it. |
| Organizations see in their [audit log](../security/audit-log.md) what a platform administrator changed for them, with the reason. | Platform administrators: write reasons the organization may read. |
| A removed person is no longer admitted again by signing in. | Invite or add them, or let directory synchronisation do it. |
| Service accounts get their roles and teams on their own page. | Nothing. See [Roles, teams and keys of a service account](../api/authentication.md#service-accounts). |

### Before you go back to v0.38.2

`db-check` protects from this release on: after going back to an earlier release, start v0.38.3 again to restore the
database rights of the API and the console. A connection made new on v0.38.3 reads only its person's own data on the older
server. Custom roles lose the four AI permissions.

## From v0.38.1 to v0.38.2

A release of fixes. No new required setting. Back up first. The `migrate` step makes seven small changes to the database, and
the API does not need to stop for them. The site does not answer for a short time while the containers are replaced; reload a
page that stays blank. Do not stop the migration while it runs. If you come from v0.37.0 or older, install v0.38.2 directly and
read [From v0.37.0 to v0.38.0](#from-v0370-to-v0380) and [From v0.38.0 to v0.38.1](#from-v0380-to-v0381) too.

What the seven changes do:

1. A scan step can say how many reports were not saved.
2. A temporary limit of an organization keeps the limit it replaced. Limits that exist are not changed.
3. An answer of the assistant keeps the data level it was written at.
4. Where an organization chose **Restricted** for its own AI provider, the connection it was chosen for is noted.
5. A report that failed keeps the time of its next try.
6. An index for these tries. It is built while the table stays in use.
7. Two built-in roles get their new names.

### Check before you upgrade

| If you | Do this |
|---|---|
| read `finding_stats` with a script or an AI application | `by_severity` is now called `by_severity_all_states`. The new `open_by_severity` counts open findings only. |
| react to the error codes of a refused organization sign-in | `ACCOUNT_LINK_REQUIRED` replaces `SSO_NOT_A_MEMBER` and `SSO_DIFFERENT_METHOD`. `SSO_NOT_CONFIGURED` replaces `SSO_PROVIDER_INACTIVE`. The exact reason is in the log of the API. |
| limit what AI applications may do in your organization | The list has a new line, **Work on findings for you**. It is not ticked. Tick it under **Settings > AI > Outside AI apps (MCP)**, tab **Policy**, if applications may confirm findings and start work for a person. |
| use **Restricted** with the AI of the platform | It stops with the upgrade and **Internal** is sent, unless the platform's provider is marked as internal. If that provider runs in your own network, a platform administrator can mark it in the platform console under **Settings > AI provider** (**Mark as internal**). After that an administrator of the organization chooses **Restricted** again. The choice for an organization's own provider stays. |

### After the upgrade

| What behaves differently | What to do |
|---|---|
| An AI application connected with v0.38.1 keeps the access it had. It cannot confirm a finding or start work. | Each person [connects it again](../user-guide/12-connect-an-ai-assistant.md#connected-with-v0381-or-older), once. |
| A limit with an end date goes back to the limit before it when it ends. For limits set before the upgrade that earlier limit is not known. When they end, the limit set here is gone, as before. | Read the list at `GET /api/v1/admin/limits/without-previous` and [set the limit that comes after](../console/organizations-and-users.md#limits-with-an-end-date). |
| A report that could not be saved is tried again after 1, 6 and 24 hours, and once after an update. Failed reports that are still kept run once now. They never replace newer results. | Nothing. Older scans can show results that were missing. |
| A conversation with the assistant that began before the upgrade can still be read. Its earlier answers are not sent to the model, unless the level is **Restricted**. | Start a new conversation if the assistant misses something said before. |
| The built-in roles Fixer and Fix lead are called **Remediator** and **Remediation lead**, in the console and in the names the API returns. Their keys in the API, SCIM and the sign-in settings (`fixer`, `fix_lead`), their permissions and the people who hold them are the same. Audit log entries written before the upgrade keep the old names. | A script that finds these roles by name needs the new names, or better their key (`slug`). |
| The person a finding is assigned to is its **Assignee** everywhere in the console. In the CSV file of the findings list, the column **Assigned to** is now called **Assignee**. The API still calls it `assigned_to`. | A script that finds the column by its header needs the new one. |
| Ten role templates are offered, and Scan operator as an addition. Four of them allow more than before (Security analyst, Security lead, Application security engineer and Tester), and [eight are no longer offered](../identity/roles-and-permissions.md#role-templates). Roles and teams made earlier keep their permissions. | Where a role or team shows **Template update available** or **Update available**, review it and apply it if you want the new permissions. A script that creates roles or teams from a template that is no longer offered gets 400 `ROLE_TEMPLATE_NOT_OFFERED`: use the replacement. |

### Before you go back to v0.38.1

Going back undoes the seven changes. This is what it means for your data:

| What | After going back |
|---|---|
| Limits with an end date | One that has ended is replaced by the limit before it. One that still runs loses the note of the limit before it: when it ends, the limit set here is gone. |
| AI data level | **Restricted** holds for the platform's AI again where an organization had chosen it. Where the choice for an own provider had ended because the connection changed, the level becomes **Internal**. |
| Answers of the assistant | They stay, without their data level. |
| Reports that wait for another try | They are not tried again. |
| Role names | The two roles are called Fixer and Fix lead again. Who holds them does not change. |

## From v0.38.0 to v0.38.1

A release of fixes. No new setting. Back up first. The `migrate` step makes one small change to the database and changes no
rows. The site does not answer for a short time; reload a page that stays blank. Do not stop the migration while it runs.
If you come from v0.37.0 or older, install v0.38.1 directly and read [From v0.37.0 to v0.38.0](#from-v0370-to-v0380) too.

### Check before you upgrade

| If you | Do this |
|---|---|
| let members set the business unit of an asset group | They can no longer set, change or clear it, nor delete a group that is linked to a unit. The unit decides how critical the assets are, and so the priority of their findings. Make a role with `ctem:priority_rules:write` for the people who should do this. Owners and administrators keep it. |
| create teams with a script | Whoever creates a team with access is no longer put into it, unless they own the organization. |
| read counts through the API | A missing or empty number means "not known", not 0: `count` in `GET /api/v1/findings/quick-views`, the finding queues and `total` in `GET /api/v1/me/inbox/summary`, and `finding_count` and `critical_finding_count` of a business unit. |
| read `GET /api/v1/vulnerabilities` | It now lists only the CVEs of findings the caller may see. |

### After the upgrade

| What behaves differently | What to do |
|---|---|
| Claude Code can comment, propose a false positive or an accepted risk, and report a fix. A connection made earlier can only read. | Remove the connection and [add it again](../user-guide/12-connect-an-ai-assistant.md#claude-code). |
| AI applications on a person's own computer can sign in to an installation without a way to the internet. | Nothing. See [Does it need a public address?](../user-guide/12-connect-an-ai-assistant.md#does-it-need-a-public-address) |
| A business unit also counts the assets of its asset groups, so its figures can go up. | Nothing. |
| **Offboard** is now called **Remove**. The API and the names in the audit log are the same. | Nothing. |
| For 7 days after an owner was blocked in the console, **Recover ownership** needs the approval of another platform owner. | Unblock the owner if that is enough. |

### Before you go back to v0.38.0

Accepted tasks for one benchmark control become tasks of the kind "manual". The tasks stay.

## From v0.37.0 to v0.38.0

No new required setting. Back up first. The site does not answer while the upgrade runs: a short time on most installations,
several minutes on very large ones. The full list of changes is in the [v0.38.0 changes](#every-change-of-a-release).

### Check before you upgrade

| If you | Do this |
|---|---|
| use AI, also only through an outside application or an API key | After the upgrade nobody can use AI, owners included, until an owner or administrator [chooses who can](../user-guide/12-connect-an-ai-assistant.md#before-the-first-connection-who-can-use-ai). Have that person ready. |
| use the key of a service account for AI | It works only while the person who created the account can use AI. If that person has left, make a new service account and key. An organization that used AI only this way gets no notice. |
| run several servers | Stop all v0.37.0 servers before you start v0.38.0. If they ran side by side, restart the v0.38.0 servers once. |
| have long database sessions | End them first. The upgrade waits up to 16 minutes for a table that is in use. If it gives up, nothing is lost: run it again. |
| want to watch the migration | Do not stop or kill it while it runs. If it was cut off and the upgrade says "marked dirty", do not start the old version. Follow **If the upgrade was cut off** in the [v0.38.0 release notes](https://github.com/openctemio/openctem/releases/tag/v0.38.0). |
| receive administrator alerts on a webhook | A test message now has the type `openctem.alert`, like a real alert. In the log, watch `alert=alert_not_delivered` instead of `alert=alert_webhook_failed`. |
| read owners with the MCP tool `get_asset` | They are in the section `owners`, no longer in `overview`. |
| read dashboard figures through the API | A figure that could not be measured is now `null` where it was 0. |

### After the upgrade

| What behaves differently | What to do |
|---|---|
| Every AI application and API key gets `403 AI_ACCESS_REQUIRED` until its person is on the list. Connections stay. | Add people or groups under **Settings > AI > Who can use AI**. |
| Priorities count an asset that was really reached from the internet, also when its exposure is not public. Open findings are ranked again once and only become more urgent. Due dates can move earlier, never into the past. Each organization gets one summary. | Look at the new P0 findings from the link in the summary. |
| Ranking runs in the background. With millions of findings it can take longer than a day. | Nothing. Until its turn, a finding keeps its class. |
| A dashboard shows the old figures until its next refresh, one hour by default. | Press **Refresh now** if you need it earlier. |
| Background jobs can start 6 to 11 minutes after the first start, and imports that were running go on after 5 to 6 minutes. | Nothing. |
| **Settings > Alerts** in the platform console says "not confirmed" for each destination. | Press **Send test** and answer whether you saw the message. |
| Page monitoring looks for keys and tokens in the pages it watches, so new exposures can appear. | Check them as usual. |
| A vulnerability whose findings are all accepted risks reads "Affected", no longer "Not affected". | Nothing. |
| **Organization settings** in the sidebar is called **Settings**, and AI has its own group in it. | Nothing. Old links work. |
| Leaked accounts imported by an old version can hold extra fields in clear text. The console says how many. | Encrypt them under **Settings > Leaked credentials** in the platform console. |

### Before you go back to v0.37.0

Stop all open work of AI agents first. If the server was killed, wait 5 minutes before you start v0.37.0. People who had
Findings open reload the page once.

## From v0.36.5 to v0.37.0

No new required setting. Back up first. The migrations in the `migrate` step add tables, columns and one index, and
the API does not need to stop. They change no finding. They do take one permission from two built-in roles and mark the
proxy pools that sensors use. The full list of changes is in the [v0.37.0 changes](#every-change-of-a-release).

### Check before you upgrade

| If you | Do this |
|---|---|
| have people with the built-in **Member** or **Viewer** role who work with leaked accounts | These roles no longer see leaked accounts, and neither do the API keys of these people. Make a role with **See leaked accounts** and add the people to it. Owners and administrators keep the access. Roles you made yourself do not change. |
| made a role without `ai_triage:read` so that its members do not read AI answers | Whoever may open a finding now reads what the AI wrote about it. What was sent to the model and what it cost still needs `ai_triage:read`. Clients of a pentest campaign no longer get AI answers. |
| have a large findings table | The upgrade builds one index on it, then drops the index it replaces. Findings can be read and written meanwhile. Keep disk space free for the new index. In a test with 250,000 made-up findings it took 14 MB. |
| have a large findings table (second index) | The upgrade also builds an index for the open findings of each asset and waits until it is ready. This one replaces none, so it needs its own disk space. In a test with made-up findings on PostgreSQL 17 it took 47 MB for 450,960 findings and 214 MB for 2,044,540. |
| use automations with **Run AI triage** | The owner of the automation now also needs `ai_triage:trigger` and `findings:write`, with the finding in their data scope. Otherwise the step is refused, and after 20 failed runs in a row the automation is paused. Give the owner the permission, or let a person who has it switch the automation off and on. |
| receive webhooks from automations | `event_type` is now `workflow_notification`, no longer `test`. Change a receiver that waits for `test`. |
| put links into the text of Slack or Teams messages of an automation | Addresses in the text are no longer clickable. Put the address into the link field of the step, which stays a button. |
| use a proxy pool on a sensor | The pool keeps carrying every target, internal ones too, until somebody answers **Where does this proxy lead?** on the Proxies page. See [Proxies for scans](../sensors/proxies.md#where-a-pool-leads). |
| set proxy pools with a script | Send `carries` with a new pool. Setting a pool for a sensor answers `409 PROXY_POOL_REACH_UNANSWERED` until the pool has an answer. |
| connected your own AI application or script over MCP | For a connected application `list_findings` now starts with the filters of the Findings page: open findings, no compliance checks. `left_out` says how many are hidden. Send `state=all`, `severity=info` or `practice=compliance` for the rest. API keys work as before. |
| import leaked accounts with a script | A resolved leak is reopened only by new evidence, and `reactivate_resolved` is `true` when a JSON import leaves it out. A CSV row that cannot be read is reported with its number, and a file without one readable row answers 422. |
| approve or activate exclusions with a script | The answer can be `409 EXCLUSION_CLOSES_CRITICAL_FINDINGS`. Send `{"confirm_critical": true}` to go on. |
| approve AI knowledge with a script | Approving a folder no longer approves the texts in it. Approve each file with `POST /api/v1/ai/knowledge/files/{id}/approve`. |

### After the upgrade

| What behaves differently | What to do |
|---|---|
| Open counts on dashboards leave out findings that are [held for a check](../user-guide/05-exposures-and-findings.md#held-findings), so they can be lower. A background job counts again; no finding changes. The chart marks the day. | Nothing. |
| The net change of open findings follows a finding that is reopened, held or released. What came back before the upgrade is not known: a period that began earlier says from which date its change is complete. | Nothing. |
| The open findings of an asset group can be lower: compliance results and assets out of scope no longer count, and findings linked as one issue count once. | Nothing. |
| The number of exposed services on the attack surface summary can go up: services of assets with public exposure were missing. Priorities and grades do not change by it. | Nothing. |
| `server doctor` and the log at the start say how many live automations ask the AI with an owner who may not. | Fix the owner of each one. The page of the automation names the missing permission. |
| A message step of an automation fails when its channel is not connected or refuses the message. Before, it was shown as sent. The steps after it do not run. | Repair the channel. |
| An automation that starts when an AI run ends and asks the AI again can no longer be saved or switched on. | Change its trigger. |
| Where the organization has or had a proxy pool, a scan does not close a finding on an internal address that was last seen before the upgrade, until a scan has seen it again. | Start a retest, or close it by hand. |
| Priorities of findings on assets that were changed from public to private correct themselves in the first run. Deadlines are not moved later. | Nothing. |
| An AI agent can no longer be made the assignee of a finding, a task or a campaign. What was assigned before stays. | Nothing. |
| Input tokens include what the AI provider had in its cache (Claude format), so the monthly limit can be reached earlier. | Check the limit if your provider or gateway caches. |
| A member with limited data access can change an exclusion of a name only when they also see the assets on its addresses. | Let somebody with access to all assets change it. |
| PostgreSQL cleans up the findings table after 2% of its rows changed instead of 20%: more often, with less work each time. | Nothing. |
| [Ask](../user-guide/ask.md) is off. Until it is set up, only owners and administrators see its button. | Turn it on, or save it as off to hide the button. |
| A browser tab opened before the upgrade does not update the AI status of a finding by itself. | Reload the page. |

### Before you go back to v0.36.5

An earlier version sends every target of a sensor through the pool set for it, internal ones too, also when the pool was
answered "out to the internet". Take such a pool off its sensors first. The answers, and AI knowledge drafts that were not
sent, are lost. The built-in Member and Viewer roles see leaked accounts again.

## From v0.36.4 to v0.36.5

No new setting, no migration and nothing to check first. In v0.36.4 the page of new AI work showed no token
limit field and no start button, so it could not be started from the browser. Both are back. Work that was
prepared in v0.36.4 can be started after the upgrade.

## From v0.36.3 to v0.36.4

No new required setting. Back up first. The migrations in the `migrate` step delete no findings, assets or settings, and the API
does not need to stop. The full list of changes is in the [v0.36.4 changes](#every-change-of-a-release).

### Check before you upgrade

| If you | Do this |
|---|---|
| expect certain scans of a repository and its gate policy blocks | The pipeline now fails when no job of the shared run does an expected scan. Another scan with the same tool no longer counts. Add the missing job, or take the scan off the expected ones. |
| use automations about pentest findings | A step no longer sends such a finding to a notification channel, and a step runs only when the owner of the automation (for a manual run, the person who starts it) is a member of the campaign or an administrator. Open these automations and check them. |
| search the service log for refused sign-ins | The `audit event` line no longer has `actor_email`. Use the `sign-in refused` line with the account's id, or the audit log. |
| read the token out of a copied password link with a script | Stop at `&`: the address follows the token. |
| change the scope with a script | It can get `409 SCOPE_ENTRY_CHANGED` when somebody changed the entry at the same time. Read the entry again and repeat the change. |
| add repositories through the API with the code host's branch name | Send `default_branch_source: "code_host"`. Without it the name counts as chosen by a person, and a rename at the code host is not followed. |
| do not want lines of code around a leaked secret to leave the machine | Set `OPENCTEM_CODE_SNIPPETS=false` in the CI job and `SENSOR_CODE_SNIPPETS=false` on the sensor before you update the CI runner or the sensor. This upgrade alone sends no such lines. |
| require two-factor sign-in and have members who connected AI applications | A connection of a member who has not set up two-factor stops within about 10 minutes of its next use. Ask these members to set it up, then connect the application again. API keys keep working. |
| connected an AI application that publishes its description on a private address | It keeps its connections, but nobody can connect it anew. An owner or administrator registers it under **Settings > AI > Outside AI apps (MCP)**. |
| have your own AI application or script on the MCP endpoint | An argument the tool does not list is refused, `tenant_id` included. Use the names from `tools/list`. |
| compare `content_sha256` of evidence with your own hash | The value is now the hash of the masked item. |
| ask for approval of exceptions | An exception approved by too few people stops closing new findings. Open findings can rise and a pipeline can block. Get the missing approvals. |
| blocked a CI project, renamed it and accepted it again | It is refused after the upgrade, because a block now follows the project. Unblock it if you want its results. |
| read pentest findings out of channel messages | The title and the reason are no longer in the message. Open the finding from its link. |

### After the upgrade

| What behaves differently | What to do |
|---|---|
| The new permission **View CI Runs Only** is in the role templates Security analyst and Remediation owner. Roles made earlier keep their permissions. | Turn it on in the roles whose members should see CI runs. |
| Syncing a repository whose default branch nobody chose takes the one of the code host. Its findings may close or open again with the next pipeline. | Check the default branch of the repository. |
| Exposures left from very old versions are on the Exposures page, with the type "custom". The upgrade log says how many were copied. | Look through them if there are any. |
| An alert tells you when a connected CI server keeps sending jobs that are refused. | Compare the audience in the job with the one on the CI/CD page. |
| A backup that failed without being noticed now shows as failed. | Read the last backup's log. |
| When a pipeline runs one tool in several jobs, a finding stays open until as many clean scans ran as when it was last reported. | Nothing. |
| Coverage can say "Not known" where it said "Fresh", and ATT&CK and simulation figures can change, because all rows are counted. | Nothing. |
| An archived or retired asset that a scan sees again comes back into the lists with a label. Counts can be higher that day. | Choose for each one whether it is in use again. |
| A default branch or visibility nobody named reads "not known", and `default_branch` and `visibility` can be absent in API answers. | Set the default branch of these repositories. |
| Findings of repositories that wait to be closed are under "Ready to close". Outdated proposals are withdrawn. | Decide on the ones that remain. |
| A finding a person kept open stays open until a scan sees it again, a requested retest passes or a person changes it. Findings kept open earlier and still open are included. Approving a suppression rule can still close one, and so can a later scan after "Reopen: not fixed". | Nothing. |
| A deleted asset can be restored for 30 days. Assets deleted before the upgrade cannot. | Nothing. |

If the default branch is renamed at the code host, sync the repository or set the new name on its page. Until then,
findings on the renamed branch count as findings of another branch and are not in the open list.

Backups can now be encrypted with the recovery passphrase. This is off until you turn it on with
`./openctem backup-encryption on`.

## From v0.36.2 to v0.36.3

No new required setting. Back up first: the `migrate` step **removes two unused tables**,
`taxonomy_entries` and `vulnerability_report_content_archive`. No page, API or report used them.
To keep the old CVE text of the second one, export it before the upgrade, in the `deploy` directory,
or keep your backup:

```bash
docker compose exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "COPY vulnerability_report_content_archive TO STDOUT WITH CSV HEADER"' > cve-text.csv
```

Going back one version brings both tables back empty. The full list of changes is in the
[v0.36.3 changes](#every-change-of-a-release).

### Check before you upgrade

| If you | Do this |
|---|---|
| use automations with a condition | They may act differently, mostly doing less. Open each one, run **Preview** and compare it with the steps of its latest runs. A step that should always run belongs before the condition, or on its own line from the trigger. Run Preview again after the upgrade. See [Automations](../how-it-works/remediation/automations.md). |
| run behind your own proxy with `OPENCTEM_TLS_MODE=http` and `OPENCTEM_ADMIN_SITE=port` | Check that the name administrators type is `OPENCTEM_HOSTNAME`, or set `OPENCTEM_ADMIN_PUBLIC_URL` to it. Any other name now gets `421`. See [TLS and the gateway](../install/tls-and-gateway.md#the-platform-consoles-site). |
| turned on **Dependency and image vulnerabilities block only when a fix exists** | Merge requests may start to fail, because more vulnerabilities count as having a fix. Set the gate to warn while you work the list off. |
| have repositories with two default branches, or none | Set the default branch of the repository. Until then nothing closes there. |
| use a GitHub webhook and want a renamed default branch picked up at once | Add the `repository` event besides `push`. |
| change the scope with an API key | A wide target or a closing exclusion can now be `pending`: approve it in the console. A key can no longer change wider entries, networks or scope settings. See [Members who see only part of the assets](../scanning/scope.md#members-who-see-only-part-of-the-assets). |
| use the **Standard** or **Strict** scan approval preset | The rule reads only the tags `production` and `prod`. Tag your production assets. |
| use `{% raw %}{{.trigger.finding}}{% endraw %}` in the text of a notification step | An object now prints its fields as `title: ..., severity: ...`, and `{% raw %}{{.trigger.assets}}{% endraw %}` lists the names. |

### After the upgrade

| What behaves differently | What to do |
|---|---|
| Results of dependency scans on branches and merge requests are stored again. Results that were refused are not stored afterwards. | Run the pipeline again for open merge requests and for the branches you follow. |
| Findings of another branch may count again, and closed ones that are still reported reopen, in repositories that had no known default branch or two. | Nothing. Check the default branch of each repository. |
| A scan closes a finding only with the same settings, address, port and, for internal addresses, scan zone as the scan that last saw it. | Retest, or scan with the earlier settings. The finding's timeline says why it stayed open. |
| Content catalog, wordlists and detection rules follow the **Scanner Templates** module. Organizations without it no longer see them. | Turn the module on in **Settings > Organization > Modules** to see them. |
| Audit chain breaks that already exist are told to the platform administrators once, and a warning of the system watch that already stands is sent once more. | Look at the **Audit chain** tab of the organization in the console. |
| The retest queue counts only fixes that wait for a retest, so its number can be lower. | Nothing. |
| The ClamAV example for Kubernetes runs without root. | Apply `clamav.yaml` again. If you replaced the signatures volume, group 101 must be able to write to it. |

### Before you go back to v0.36.2

Earlier versions do not know about the new waiting states. First approve or reject the scope targets
and exclusions that wait on the Scope page: an earlier version puts them into effect. Switch off
the Tenable.sc connectors that wait for the scope confirmation.

## From v0.36.1 to v0.36.2

No configuration change. Back up first; the migrations in the `migrate` step add columns and
allowed values, drop one unused index and make one column longer. None changes stored rows. The full
list is in the [v0.36.2 changes](#every-change-of-a-release).

| What behaves differently | What to do |
|---|---|
| A repository scan leaves a finding open when the scanner's rules or version changed since it was last reported. This also happens on the first scan after the upgrade where the rules were not recorded before. | Close by hand what was fixed at the same time: filter the findings list by **Observation**, **Not seen recently**. |
| A false positive may come back once, linked to its old decision, when a scanner says for the first time exactly what it is about. | If it is the same problem, make the same decision again on the new finding. |
| A bulk change stops when its author loses the access it needs. What was changed stays. | Nothing. The result says how many findings were not reached. |
| Values that look like credentials are masked in lines of code, also in findings already stored. A value with an unusual form or without a name may still be visible. | Nothing. |
| Ticket text follows one masking rule. Existing tickets keep their text. | Nothing. |
| API: `POST /api/v1/admin/settings/ai/test` answers 200 with details instead of 204. `POST /api/v1/organization/settings/ai/masking/real-data` and `.../real-data/secrets` need `version`. A bulk operation can end as `stopped`. | Change the scripts that use these routes. |

After the upgrade:

- If an import of a new scan did not close findings that were fixed, import a new scan of that host.
- If `install.sh` stopped right after it wrote `.env`, run it again.

Going back: a server before v0.36.2 does not know the new AI provider kinds and calls your AI server
without the extra headers. Before you go back, choose another provider, remove the headers or turn
the connection off.

## Releases before v0.35.1

The repository [openctemio/openctem](https://github.com/openctemio/openctem) was created again on
22 December 2026, at the same address and with a new history. v0.35.1 is the first release with
files there.

**Do you run v0.35.0 or earlier? Upgrade straight to v0.35.1 or later.** You do not install the
versions in between, but read [what changed](#every-change-of-a-release) in each of them first.
Only if the `migrate` service says that your database is older than its baseline, start an older
release in between: its images are still there.

For v0.35.0 and earlier this means:

| What | Now |
|---|---|
| Container images | All versions stay on `ghcr.io`. Check the signature, the SBOM and the build provenance with `cosign`, as before ([Verify a release](versioning.md#verify-a-release)). |
| Files of a release (the install bundle, binaries, offline image files, checksums) | Not offered any more. Keep the copies you have; their signatures still check. |
| `gh attestation verify` | Finds nothing for these versions. Use `cosign verify-attestation` for images. |
| List of changes | The table above and [`CHANGELOG.md`](https://github.com/openctemio/openctem/blob/main/server/CHANGELOG.md). The release notes on GitHub are gone. |
| Security advisories | Published again [with new ids](https://github.com/openctemio/openctem/security/advisories). Old links do not open. |
| Old links to pull requests, issues and commits | They do not open, or show something else: the numbers start again from 1. |

**Do you run from a git checkout made before that day?** Clone the repository again. Do not pull,
fetch or merge into the old folder: the two histories have nothing in common.

```bash
git clone https://github.com/openctemio/openctem.git openctem-new
OLD=/path/to/old/openctem/{{ site.data.versions.backend_dir }}/deploy
NEW="$PWD/openctem-new/{{ site.data.versions.backend_dir }}/deploy"
# your settings and secrets: copy those that exist
for f in .env ca certs backup-secrets sensor/sensor-policy.yaml docker-compose.override.yml; do
  if [ -e "$OLD/$f" ]; then cp -a "$OLD/$f" "$(dirname "$NEW/$f")/"; fi
done
```

Then follow [Docker Compose](#docker-compose) in the new folder. The data is in Docker volumes and
stays where it is. Keep the old folder until the new release is healthy. If you changed files of the
repository itself, carry those changes over by hand.

## Release-specific guides

| From | To | Guide |
|---|---|---|
| CTIS 1.x | CTIS 2.0 | [Migrating to CTIS 2.0](ctis-2-migration.md): platform, sensors, `openctem-ci`, the Tenable connector and the asset collector are upgraded together; data migrates on start; rollback restores the pre-upgrade backup. |
| v0.38.6 | v0.38.7 | Back up first. Read [From v0.38.6 to v0.38.7](#from-v0386-to-v0387). |
| v0.37.0 to v0.38.4 | v0.38.7 | Back up first. Read every section from your version up to [From v0.38.6 to v0.38.7](#from-v0386-to-v0387). There is no v0.38.5 to install. |
| v0.38.2 | v0.38.3 | Back up first. Read [From v0.38.2 to v0.38.3](#from-v0382-to-v0383). |
| v0.38.1 | v0.38.3 | Back up first. Read [From v0.38.1 to v0.38.2](#from-v0381-to-v0382), then [From v0.38.2 to v0.38.3](#from-v0382-to-v0383). |
| v0.38.0 | v0.38.3 | Back up first. Read [From v0.38.0 to v0.38.1](#from-v0380-to-v0381), then [From v0.38.1 to v0.38.2](#from-v0381-to-v0382) and [From v0.38.2 to v0.38.3](#from-v0382-to-v0383). |
| v0.37.0 | v0.38.3 | Back up first. Read [From v0.37.0 to v0.38.0](#from-v0370-to-v0380), then every section up to [From v0.38.2 to v0.38.3](#from-v0382-to-v0383). |
| v0.38.1 | v0.38.2 | Back up first. Read [From v0.38.1 to v0.38.2](#from-v0381-to-v0382). |
| v0.38.0 | v0.38.2 | Back up first. Read [From v0.38.0 to v0.38.1](#from-v0380-to-v0381), then [From v0.38.1 to v0.38.2](#from-v0381-to-v0382). |
| v0.37.0 | v0.38.2 | Back up first. Read [From v0.37.0 to v0.38.0](#from-v0370-to-v0380), then [From v0.38.0 to v0.38.1](#from-v0380-to-v0381) and [From v0.38.1 to v0.38.2](#from-v0381-to-v0382). |
| v0.36.1 | v0.36.2 | Back up first. Read [From v0.36.1 to v0.36.2](#from-v0361-to-v0362). |
| v0.35.2 | v0.36.1 | Database migrations run in the `migrate` step; the API does not need to stop. Read [From v0.35 to v0.36](#from-v035-to-v036) first: GitHub workflow issues, SCIM groups, out-of-scope counts and a few scripts behave differently. There is no v0.36.0 to install. |
| v0.35.1 | v0.35.2 | A patch release, no database migration; the API does not need to stop. The bundled sensor stays v0.44.1. **Do you name an AI model yourself?** (`AI_PLATFORM_MODEL`, the platform console, or **Settings > AI** of an organization): your value is kept, so check that the provider still has it. `claude-sonnet-4-20250514`, the former default, no longer works: remove the variable to use the new default, or name a current model, then restart the API. **After you upgrade** a Docker Compose install, make the [recovery kit](backup-restore.md#recovery-kit) with `./openctem recovery-kit create` and keep it off the server: the images of v0.32.0 to v0.35.1 did not have this command. **Tenable.sc:** the Compose install now runs connector v0.4.0 by default; before, it ran v0.3.0. If `.env` sets `TENABLE_CONNECTOR_VERSION`, that version still wins: set it to v0.4.0 or later, or remove it. Fixed: AI features work with the current models of Anthropic, OpenAI and Google. Every change: {% include release-link.html v="v0.35.2" %}. |
| v0.35.0 | v0.35.1 | A patch release with two small migrations (two columns with a constant default, and one replaced function), which the `migrate` service applies before the API starts; the API does not need to stop. The bundled sensor of the Compose install is v0.44.1. **Check your Jira routing rules:** saving them in the console before this version removed the **Asset groups** condition, so a rule meant for one asset group matches findings of every group. Add the group again where it is missing; the earlier rules are in the audit log, in the events `integration.updated`. **Mirrors:** the installer now checks signatures with `ghcr.io/sigstore/cosign/cosign:v3.1.7`. Mirror it, or name your own with `OPENCTEM_COSIGN_IMAGE`. **AI connections with an API key:** a key limited to assets or campaigns now needs `findings:read` or `pentest:findings:read` as well to return findings. **CI without the GitHub App or a GitLab connection:** a secret found on a pull request opens no "Rotate" task any more until a branch of the repository has it. Fixed: tickets on Jira Cloud and Teams Workflows webhooks work. Every change: {% include release-link.html v="v0.35.1" %}. |
| v0.34.0 | v0.35.0 | 30 migrations, which the `migrate` service applies before the API starts; the API does not need to stop. They add tables, columns and indexes, and checks that are added without a scan and validated later. A task that a sensor holds without a lease goes back to the queue (none is expected). After the upgrade a background job sorts operating system readings into the category **Operating systems** and links them to their software; it deletes nothing. An installation with `DB_ADMIN_USER` runs this release's `least-privilege-roles.sql` again after the migrations. **Before you upgrade:** (1) The API now sends its own outbound requests through `HTTPS_PROXY` (with `NO_PROXY`) when `OPENCTEM_EGRESS_PROXY` is not set, and a malformed value stops the start: check whether the API container has one ([Outbound connections](/console/settings/#outbound-connections)). `OPENCTEM_HTTPSEC_FEED_PROXY` still works and is deprecated. (2) The console service reads `NEXT_PUBLIC_APP_URL`, the same value as the API's `APP_URL`, for the sign-in test. The Compose file sets it; set it yourself if you run your own manifests. **After you upgrade:** update the Tenable.sc connector to v0.4.0 or later ([Upgrading](/sensors/connector-tenable/#upgrading)); with an older one no Tenable.sc finding closes by itself. Update your sensors to v0.44.0 or later: **Was this us?** can answer "No" only for tasks that ran on such a sensor. **Behaviour changes:** a Tenable.sc finding closes only when a check of the same machine proves the fix, which connector v0.4.0 or later reports; accepting the risk of a pentest finding is an exception request with an end date; a ticketing connection with issue links cannot be deleted, use **Disconnect and keep history**; changing the criticality of a business unit or service now needs the permission for priority rules. Only CI runs of a repository's default branch update its package list: for a repository whose default branch is not `main`, check that OpenCTEM knows it (**Default branch** on its CI/CD connection). A scan that targets a group with a rule asks for approval once more where scan approval is on. Owners of key assets are asked to confirm them; turn it off under **Settings > Findings and assets > Asset lifecycle**. **Optional:** let your Jira webhook also send the events issue deleted, comment created and comment updated ([Jira](../user-guide/connect-jira.md)); a deleted issue is otherwise found by a daily check. **Removed:** `POST /api/v1/assets/{id}/scan`, which never started a scan. **Known issue:** creating tickets on Jira Cloud fails in this release and earlier ones, because Jira Cloud removed an address OpenCTEM used; upgrade to v0.35.1. Every change: {% include release-link.html v="v0.35.0" %}. |
| v0.33.4 | v0.34.0 | Four additive migrations, which the `migrate` service applies before the API starts: a new table `asset_aliases`, a nullable column `tenants.ci_builtin_enforce`, a nullable column and a partial index on `sensor_pairings`, and one column on `saml_providers`. No data is rewritten and the API does not need to stop. **Before you upgrade:** (1) The platform console binds to loopback by default. An install that reached the console on `<host>:8443` from a LAN or VPN sets `OPENCTEM_ADMIN_BIND=<that interface's IPv4 address>` in `.env`; behind a proxy or load balancer, list it in `OPENCTEM_TRUSTED_PROXIES`. The all-in-one image published on loopback needs `-e OPENCTEM_ADMIN_BIND=127.0.0.1`. (2) SAML sign-in identifies people by a permanent user ID. Set the NameID format of the OpenCTEM application at your identity provider to Persistent (`urn:oasis:names:tc:SAML:2.0:nameid-format:persistent`); without it, SAML sign-ins are refused after the upgrade. There is no e-mail re-match by default. Entra ID connections need no change. See [Sign-in configuration](../identity/sign-in-configuration.md#saml). (3) The `SSO_ENTRA_*` variables are removed and the API does not start while any is set. Add a Microsoft Entra ID identity provider to each organization that used them (**Organizations**, the organization, **Sign-in**), then unset the variables. **Also in this release:** Codeless sensor pairing is bound to one organization (the one its join hint names, or the installation's only organization). On an installation with several organizations, a sensor that starts without a code, token or organization is refused (`pairing-organization-required`): pair with the console's pairing code (the Add sensor dialog) or a token. Paired sensors are not affected, and pairing requests open during the upgrade cannot be claimed: sensors open a new one within 10 minutes. A sensor's poll of `GET /api/v2/sensor/commands` claims only the commands it returns, up to its free slots (sensors on sdk-go v0.18.0 or later already do). Scan triggers, quick scans, emergency runs, asset scans and discovery runs are rate limited per member and per organization (scan triggers: 10 a minute per member and 20 a minute per organization; quick scans: 5 and 10). Helm: a console site behind a `LoadBalancer` or `NodePort` Service with a private range in `admin.allowedCidrs` needs `gateway.caddy.frontProxies`, or `admin.loadBalancerPreservesSource=true` when the load balancer keeps the client's source address (chart 0.48.0 stops the render until one is set). `./install.sh --upgrade-from <current install directory>` (in the new release's bundle directory) and `./install.sh --upgrade` (a git checkout at the release tag) now do a verified upgrade: image signatures are checked and digests pinned before start; a lower release is refused. Added: `POST /scans/quick` takes `asset_ids`, and `GET /scan-runs?sensor_id=<id>` lists the runs a sensor took. Fixed: merging assets keeps what the merged asset knew; blocking turned on for one repository no longer makes other repositories of the organization block; the "Only the default branch" workflow no longer fails every pull request job; Tenable.sc license rotation removes a batch only after its results are saved. Every change: [v0.34.0](https://github.com/openctemio/openctem/releases/tag/v0.34.0) and the generated page above. |
| v0.33.3 | v0.33.4 | A patch release, no database migration and no configuration change (the API does not need to stop): only the images change. The bundled sensor of the Compose install stays v0.43.1. Changed: the built-in list of provider shared front-end ranges (CDN and edge, shared cloud services) is refreshed from the providers' published lists (dataset version `2026-12-19.1`; scope answers already given keep their dataset version), and a weekly job now warns when the list is more than 21 days old. Fixed: in a short choice with two to four options (for example "Where the connector runs" in the Connect Tenable.sc dialog) a long label no longer runs over the next option, and the options stack when a label does not fit (the Tenable.sc placement options now read **My own connector** and **This platform**); five dialogs and cards no longer run past their edges (New report schedule on a phone, the person picker, the activity composer toggles, Edit asset group, the Vietnamese platform console overview). Every change: [v0.33.4](https://github.com/openctemio/openctem/releases/tag/v0.33.4) and the generated page above. |
| v0.33.2 | v0.33.3 | One data migration, `20261218151010_proxy_endpoint_last_quarantined`, which the `migrate` service applies before the API starts; the API does not need to stop. It adds a nullable column, `proxy_endpoints.last_quarantined_at`, and fills it for endpoints quarantined now (no lock beyond the column add). **Proxy pools:** a scan, retest or validate job waits while every enabled proxy of its sensor's pool is quarantined, instead of going out with no proxy and losing hosts (still never sent direct); a proxy is no longer quarantined for transient faults; the proxies page shows recent job faults and quarantines. **Changing a proxy pool asks you to confirm your identity again** (creating or updating a pool, the organization default, endpoints or credentials, a sensor's network path, deleting a pool); this is always on, part of the security floor, and no setting turns it off; API keys cannot make these changes. Also fixed: a feed import no longer fails when a new release is published while it runs, an unusable notification template says why in the log and the channel list. The bundled sensor of the Compose install is v0.43.1 (it was v0.43.0). Every change: [v0.33.3](https://github.com/openctemio/openctem/releases/tag/v0.33.3) and the generated page above; the proxy pages are [Proxies](../sensors/proxies.md). |
| v0.33.1 | v0.33.2 | One data migration, `custom_templates_never_chosen`, which the `migrate` service applies before the API starts; the API does not need to stop. **Custom templates in sensor jobs are now on by default**: the organization switch is on for new organizations, and the migration turns it on for existing organizations that never turned it off (it reads the audit log once, so an organization that turned it off keeps it off; it writes no audit entry, runs in batches of 500, is safe to run again, and its down migration changes nothing). Scans that use the organization's own templates are no longer refused; templates stay signed and bound by the tier ceiling, and a sensor's own host policy still decides on the host. To keep them off: **Settings > Scanning > Sensor job safety**, turn **Custom templates** off. Out-of-band callbacks stay off. **Self-approvals accept any re-verification factor:** an owner approving their own request (a finding decided alone, a group exception, a suppression rule, a scope entry, an exposure disposition) confirms it is them with a passkey or security key, an authenticator code or their password, instead of an authenticator code only; changing sign-in methods is unchanged. Also new: **Tenable.sc from this platform** on an installation with a single organization (the Compose installer runs the connector as its own container; an upgraded install keeps its old `COMPOSE_FILE` and shows **Not installed** until you run `./install.sh --tenable-connector` once, see [Tenable.sc connector](../sensors/connector-tenable.md#where-the-connector-runs)), **Rules you can tighten** in the security overview, and a fix so Tenable.sc mitigated results resolve findings again. Every change: [v0.33.2](https://github.com/openctemio/openctem/releases/tag/v0.33.2) and the generated page above. |
| v0.32.2 | v0.33.1 | Five migrations, which the `migrate` service applies before the API starts; the API does not need to stop. v0.33.0 was never published: v0.33.1 is its content plus a fix to the release's image guard (an OS fix not yet published for an image's architecture now warns instead of blocking the release), so go from v0.32.x straight to v0.33.1. From v0.32.1, v0.32.2 (two small changes) comes with it. **Blocking policies now ship off by default**; an organization switches them on to tighten. **Three migrations write the new defaults for organizations that never chose a setting, and keep what was saved:** `20261217050633_ci_connections_upgrade` (an existing GitLab connection that accepts every project accepts every branch and new projects, a connection that holds new projects stays held, and protected-only is turned off only where nobody chose it; GitHub and other providers keep their stored value), `20261217093056_retest_auto_resolve_never_chosen` (removes the stored `auto_resolve: false` that organization creation used to write, where nobody ever saved the retest settings) and `20261217094528_vuln_matching_never_chosen` (turns vulnerability matching on where it was stored off and nobody chose it). Each reads the audit log once, writes no audit entry, runs in batches of 500, is safe to run again, and its down migration changes nothing. The other two, `20261217095958_approval_batches_single_tier` and `20261217104106_suppression_rules_single_tier`, only widen a check (added `NOT VALID`, existing rows unchanged) so a group exception or suppression rule can be decided by one person. **What changes after the upgrade, for an organization that never saved the setting** (a saved choice is kept as saved): CI connections accept every branch, and an "every project on this GitLab" connection accepts new projects automatically (listed under **Accepted automatically** with a **Block** button; to tighten, **Discovery > CI/CD > the connection > Edit**, switch **Tighten: protected branches and tags only** and, under **More rules**, **Tighten: hold new projects until an administrator approves them**); the CI gate warns instead of failing the pipeline (an organization the built-in gate already failed under enforce keeps enforce; to fail pipelines, **Discovery > CI/CD > Gate > Set policy**, mode **Enforce**); scans close what they no longer find (`INGEST_COVERAGE_AUTO_RESOLVE`, `INGEST_SOURCE_RESOLVE` and `INGEST_VEX` default to `enforce`; an installation that set a value keeps it, and `dry_run` restores the old behaviour); the closing mode reads **Automatic** and a confirmed retest follows it (to send every close to a person, **Settings > Findings and assets > Finding lifecycle**, **Review first**); vulnerability matching is on (to turn it off, **Settings > Findings and assets > Vulnerability matching**); one person decides false positives, accepted risks, task exceptions and suppression rules (to ask a second person, **Settings > Organization > Approval rules**, **Always**), and high-risk automations and AI knowledge no longer wait for a second person (turn on the switch **High-risk automations and AI knowledge need a second person**); a critical finding closed by hand needs a note, not proof (**Settings > Findings and assets > Finding lifecycle**, **Proof needed to close**); the host policy the console renders sets `allow_custom_templates: true` (policy files already installed on hosts are not changed); AI assistants may be given write scopes (**Settings > AI > Outside AI apps (MCP) > Policy**, untick the scopes under **Change** to keep reads only); a sensor a person approves is trusted in the same step (untick **Trusted** in the approval form), and the unsolicited results of an organization's own trusted sensors are applied with limits instead of quarantined (`PUT /api/v1/sensors/result-policy` with `{"mode":"quarantine"}` holds them again); a new API key may live up to 365 days (**Settings > People > API keys**, **Maximum key lifetime**); a scan window override accepts any re-verification factor, no longer only an authenticator code; and an organization with a verified government or military domain may add it to its own scope. Also new: suggested rules when you add a scan approval rule, a team scope rule or a license policy rule. Intrusive retest checks are approved according to the scan approval mode (under **Off**, the default, the author approves their own check; **Strict** keeps a second person), names pasted into an asset group and hosts of an imported recon directory follow **Review discovered assets first**, a scan that asks for out-of-band callbacks while they are off is saved and runs without them (a warning on each run) instead of being refused, and adding an internal network scanner asks for its networks so the first scan of a private address runs. The bundled sensor of the Compose install stays v0.43.0. Every change: [v0.33.1](https://github.com/openctemio/openctem/releases/tag/v0.33.1) and the generated page above. |
| v0.32.0 | v0.32.1 | A patch release, no migration and no configuration change: only the images change. From v0.31.x, read the v0.32.0 row below as well; its migrations and upgrade steps apply. Changed: a failed connection test, rule source test or sync, bug-bounty program scope sync, ticket move or notification delivery now says what went wrong in one fixed sentence (could not connect, timed out, certificate not trusted, credentials refused, not found, rate limited or server error) instead of the network error or the remote server's answer; the detail is in the server log. A URL whose host does not resolve and one whose host resolves to an address the platform does not connect to get the same answer. A bug-bounty program's scope file and researcher API are read from public addresses only: a range opened under **Private networks** no longer applies to them, so a scope file URL on a private address, or on a name that resolves to one, fails with "could not connect". Also fixed: the release's image signing job now records provenance and the SBOM attestation. Every change: [v0.32.1](https://github.com/openctemio/openctem/releases/tag/v0.32.1). |
| v0.31.2 | v0.32.0 | 52 migrations, which the `migrate` service applies before the API starts; the API does not need to stop. 37 drop indexes on `findings` that no query reads or that another index already serves (102 indexes go to 66, so writes and query planning are cheaper); each is dropped concurrently in its own migration, with no lock that blocks reads or writes, and its down migration builds it again. The others: `20261130100116_ticket_routes` (two empty tables), `20261206125909_dash_recompute_generic_plan` (a setting of two functions), `20261206140436_findings_source_no_channel` (the source check of findings follows the API's list, `NOT VALID`, no row changes), `20261207110622_vuln_ssvc` and `20261207110624_vuln_ssvc_kind_validate` (new empty tables for CISA SSVC values), `20261208071949_finding_exploit_feed` (three nullable columns and a `NOT VALID` check on findings, no rewrite), `20261208090632_vuln_catalog_chunk_ledger` and four index migrations up to `20261208090636` (built and dropped concurrently), `20261209064453_automations_run_counters_bigint`, `20261209064454_run_rate_checks_not_valid` and `20261209064455_run_rate_checks_validate` (a database that already holds out-of-range rates or counters keeps those checks `NOT VALID` with a notice; no row changes), and `20261210220627_remediation_suggestions_version_bigint` (rewrites a small table). **The vulnerability catalog re-syncs once:** the chunk ledger migration resets the feed checkpoint of a snapshot left in progress, so that snapshot restarts from its first chunk, and the first snapshot after the upgrade applies every chunk once; after that a snapshot writes only the records that changed. **Migrations wait at most 10 seconds for a table lock:** `openctem-migrate` has a new flag `-statement-lock-timeout` (default `10s`, `0` waits forever). A file that runs as one transaction is tried 3 times; after that nothing of it is applied and the database is left clean, so on a busy database run the migration job again when the table is quieter, or pass a larger timeout. No configuration change: update the images and nothing else. **Keep a copy of `.env` off the server.** The [recovery kit](/operations/backup-restore/#recovery-kit) command works from v0.35.2. Before your next encryption key rotation, set `APP_CONTENT_SIGNING_KEY` and `APP_TEMPLATE_SIGNING_KEY` from `rekey -write-signing-keys` ([Backup and restore](/operations/backup-restore/#rotating-the-encryption-key)): `rekey -apply` now refuses while paired sensors hold keys a rotation would change. Security: **All read** in the role editor selects only view-only permissions; it used to also select approve, fix-apply, evidence reveal and people and role management permissions. Roles saved before keep their permissions: review custom roles widened with **All read** (Settings > Roles shows each role's risk). The scope check refuses a URL or `host:port` whose host is a single label (`https://db`), as it already refused a bare single-label name; the platform never resolves a name only a network knows (a single label, `.local`, `.internal`, `.svc`, a name in its hosts file), and scope refusals no longer show the address a name resolved to. The web session token stays in its httpOnly cookie: the session refresh no longer returns it to the browser. Behaviour changes for API clients: a taken or reserved organization URL answers 409 `ORGANIZATION_URL_NOT_AVAILABLE` (it was a 400 validation error); `POST /assets` and `PUT /assets/{id}` refuse a typed name that is not a name of the asset's type (a host name for a domain, an address for an IP address, and so on) with 422 `VALIDATION_FAILED`, while scanners, sensors, connectors and imports keep every name they report; a list of ids in a request above its ceiling answers 400 `TOO_MANY_IDS`; a duplicate unique value answers 409 instead of 500, and a taken group slug 409 instead of 400. A Jira routing rule with an asset group condition now matches, so its findings' issues go to the rule's project. Added: the [recovery kit](/operations/backup-restore/#recovery-kit), [Keys and trust](/console/settings/#keys-and-trust) in the platform console, one [ticket route table](/how-it-works/remediation/tickets/) per organization across its Jira sites, CISA SSVC exploitation values in [emerging threat scores](/how-it-works/vulnerability-intel/intel-sources/) and [finding priority](/user-guide/06-prioritization/), and the `docs-snippets-vX.Y.Z.tar.gz` archive with the commands these docs include. The bundled sensor of the Compose install is v0.43.0 (it was v0.42.1). Every change: [v0.32.0](https://github.com/openctemio/openctem/releases/tag/v0.32.0). |
| v0.31.1 | v0.31.2 | A patch release with one additive migration, `step_up_creation_default_sensitive_off`, which the `migrate` service applies before the API starts. It runs in batches, is safe to run again, and the API does not need to stop. Its down migration changes nothing, so a rollback of the images does not bring the old value back. No configuration change: update the images and nothing else. Behaviour change: re-verification (asking people to confirm their identity again) now always asks only for a small core of actions: deleting the organization, ownership transfer and owner invitations, the security settings, approving an SSO change, a domain's sign-up policy, SCIM group mappings, resetting another member's two-factor, offboarding a member or erasing their data, deleting your own account, revealing a stored secret, creating an API key or a SCIM token, trust between organizations, support access and privileged role grants. Every other action that used to ask is a sensitive action, which asks only when the organization turns it on. It is off for a new organization, for one that never saved a re-verification policy, and for one still on the default it was created with; the migration sets that last kind to off. A policy an owner saved is kept as saved. To ask again, an owner opens **Settings > Security > Sign-in**, card **Re-verification**, and sets **Sensitive actions** (every time, 10 minutes, 1 hour, 4 hours, 8 hours or once per sign-in). API keys and connected-app tokens are still refused on these actions, every action is still audited, and two-factor at sign-in is not affected. See [Step-up re-authentication](/identity/two-factor/#step-up-re-authentication). Security: a pentest campaign client is now listed only the findings published to them (confirmed by a reviewer or the lead, and still visible as they move on), and a finding that is not published answers "not found" for the client. See [Pentest campaigns](/how-it-works/remediation/pentest-campaigns/). Every change: [v0.31.2](https://github.com/openctemio/openctem/releases/tag/v0.31.2). |
| v0.31.0 | v0.31.1 | A patch release, no migration and no API change: only the images change. A person invited to own an organization could not open the invitation: with no organization yet, `/ownership-invitations` sent them back to **Organizations**, which showed a notice but no list. Both now work: the page opens for an account with no organization, and **Organizations** lists the invitations with Accept and Decline. Also in this release: the server is built with Go 1.27.5 (two fixes in `net/http` and HTTP/2), and the audit log shows a stored resource name as it was recorded. |
| v0.30.2 | v0.31.0 | Eight additive migrations, which the `migrate` service applies before the API starts: `20261202045211_ci_runs_coverage_gaps` (a column with a constant default, no rewrite), `20261202075851_finding_link_dast_same_check` and `20261202075852_finding_link_dast_same_check_validate` (a widened check, then validated), `20261202083454_asset_technologies_software_links` and `20261202083455_asset_technologies_software_backfill` (marks gone the software whose technology a scan already removed and links stored technologies to their software), `20261204105130_repository_branch_default_source` (a nullable column, no backfill), and `20261205040207_edge_links` and `20261205040208_edge_links_validate` (the tables of [external scanning](/sensors/external-scanning/) and two columns on source records). No configuration change: update the images and nothing else. Before you upgrade, read the behaviour changes. A CI run closes what it proved fixed, so a run that is not a verified push of the default or a protected branch, or whose reports were not all full scans, closes nothing, and an unbound (warn mode) sensor report marks no branch fixed. A GitLab merge request pipeline is never a run of the default branch: if merge request pipelines from a branch named like the default branch ran before the upgrade, review the repository's findings closed by CI and its baseline under CI/CD. A scan export masks credential-looking `scanner_config` values. Two templates that test the same thing show as one issue: findings stored before link on their next scan, or at once with `refingerprint -links` (dry run first, then `-apply`). Edge mode needs sensor v0.43.0 or later; the sensor installed with v0.31.0 is v0.42.1. Every change: {% include release-link.html v="v0.31.0" %}. |
| v0.30.1 | v0.30.2 | A patch release for the dashboard: its change queue no longer sticks on one batch (the log repeated `canceling statement due to user request` and the dashboard numbers stopped updating). One additive migration, `20261204065828_dashboard_dirty_queue_unstick` (one new empty table and function replacements, no data change). No configuration change: update the images and nothing else. A queue that was stuck drains on the first ticks after the upgrade. Every change: {% include release-link.html v="v0.30.2" %}. |
| v0.30.0 | v0.30.1 | A security hotfix: no migration and no configuration change; update the images and nothing else, and you can roll back to v0.30.0. Behaviour changes: the threat intel API (`/api/v1/threat-intel/*`, except `/freshness`) needs an active membership and the Threat Intel module (with the module off it answers that the module is not enabled); views that list findings next to another object (IOC matches, an asset's risk explanation, affected assets, asset groups, attack paths, detections) show only the findings the member may see in the findings list; a sensor request started with an enrollment token is approved only while the token is still valid. Every change: {% include release-link.html v="v0.30.1" %}. |
| v0.29.0 | v0.30.0 | Three additive migrations, which the `migrate` service applies before the API starts: `20261130095346` (the asset merge log records the private programs involved), `20261202024619_decision_review_proof_reasons` and `20261202024620_decision_review_proof_reasons_validate` (the review reason check is widened, then validated: no data change) and `20261202033604_finding_decision_seen_counter` (two counter columns on findings, filled from the next scan, and a trigger that resets the count when a decision changes). No configuration change: update the images and nothing else. Before you upgrade, read the three behaviour changes: a CI job started by a comment needs **Admit fork pull requests** on its trust configuration, proof reopens a finding marked not a real issue even when two people approved it, and `POST /api/v1/commands` with type `scan` answers 409 while scan approval is On or Strict. A restore with `backup.sh` needs free disk space for a second copy of the database ([Backup and restore](/operations/backup-restore/)). Every change: {% include release-link.html v="v0.30.0" %}. |
| v0.28.0 | v0.29.0 | Five additive migrations, which the `migrate` service applies before the API starts: `20261130015036_approval_signoffs_keep_after_erasure` (the sign-off key clears the person instead of deleting the sign-off: no row is rewritten), `20261130015636_suppression_rules_soft_delete` (nullable `deleted_at` and `deleted_by` and the `deleted` status), `20261130025903_organization_purging_status` (the `purging` organization status), `20261130070726_finding_flow_location_context` (the code around a data flow step) and `20261130092933_trust_request_answers` (`tenant_trusts.home_domain` and a request log). Update the images and nothing else. Rolling back the suppression migration removes the rules marked deleted. Run `openctem-ci` v0.5.1 only against v0.29.0 or later ([CI upgrade](/scanning/ci-reference/#upgrade-from-v040-to-v050)). Every change: {% include release-link.html v="v0.29.0" %}. |
| v0.27.0 | v0.28.0 | One additive migration (`20261129064253_ci_run_verdict_revisions`: new columns with defaults, three new tables and a new background job kind), which the `migrate` service applies before the API starts. Update the images and nothing else, with one optional step: to let developers re-run the OpenCTEM gate check on GitHub, subscribe the GitHub App to the **Check run** event ([GitHub App permissions](/scanning/ci-integration/#github-app-permissions)). Runs judged before the migration are never re-judged. Every change: {% include release-link.html v="v0.28.0" %}. |
| v0.26.1 | v0.27.0 | A release with web console changes only: no migration, no server change and no setting change. Update the images and nothing else. |
| v0.26.0 | v0.26.1 | A patch release with web console fixes only: no migration, no server change and no setting change. Update the images and nothing else. Every change: {% include release-link.html v="v0.26.1" %}. |
| v0.25.0 or v0.25.1 | v0.26.0 | [From v0.25 to v0.26](#from-v025-to-v026) below: one migration that renames control test framework names, outbound calls never reach the platform's own services, API clients that post a refresh token in the request body get no rotation grace, address range filters are bounded, and the scope ledger bootstrap before `SIGNER_LEDGER=enforce`. Every change: {% include release-link.html v="v0.26.0" %}. |
| v0.24.0 or v0.24.1 | v0.24.2 | [From v0.24.0 or v0.24.1 to v0.24.2](#from-v0240-or-v0241-to-v0242) below: a security hotfix with three additive migrations; check your SAML organizations before upgrading. Every change: {% include release-link.html v="v0.24.2" %}. |
| v0.23.x | v0.24.0 to v0.24.2 | [From v0.23 to v0.24](#from-v023-to-v024) below, for the vulnerability feed: the platform no longer fetches CISA KEV or EPSS itself (they arrive only inside the signed vulnerability feed), and every user sees a banner while vulnerability data is missing or out of date. |
| v0.22.x | v0.23.0 | [From v0.22 to v0.23](#from-v022-to-v023) below: the server image is renamed `openctem-server` (change a custom `API_IMAGE`, Helm `api.image.repository`, mirror, replication rule or admission policy that names `openctem-api`), PostgreSQL 17.12, findings can be held, IP range filters read recorded addresses (a backfill runs after the migration), a one-command Compose install. Every change: {% include release-link.html v="v0.23.0" %}. |
| v0.21.x | v0.22.0 | [From v0.21 to v0.22](#from-v021-to-v022) below: unset every `ADMIN_AUDIT_SINK*` setting before you start the new release (the server refuses to start while one is set); sensor v0.41.1 and later need platform v0.22.0, so upgrade the platform first. |
| v0.20.x | v0.21.0 | [From v0.20 to v0.21](#from-v020-to-v021) below: 59 migrations (two data migrations), three removed `CERT_MONITOR_*` variables stop the API from starting, sensor task credentials arrive sealed per task (bearer-key sensors are paired again, scans with a credential in their settings are edited), new pairings are signed (sensor v0.40 and later need this release), Certificate Transparency moves to platform sensors, operator commands for existing findings. Every change: {% include release-link.html v="v0.21.0" %}. |
| v0.19.x | v0.20.0 to v0.20.3 | [From v0.19 to v0.20](#from-v019-to-v020) below: no migration up to v0.20.2 (v0.20.3 adds one that widens a column), leaked-secret fingerprints re-keyed per organization on start, a scan runs as far as your tools and sensors support, the sensor release line moves to v0.38. |
| v0.18.x | v0.19.0 and v0.19.1 | [From v0.18 to v0.19](#from-v018-to-v019) below: CTIS 2.0 only (upgrade sensors, connectors and CI together), stored findings and asset names are re-keyed on start, the audit log is chained by the database, the release feed is signed keyless, the feed relay and feed proxy are optional. |
| v0.17.x | v0.18.0 | [From v0.17 to v0.18.0](#from-v017-to-v0180) below: `PLATFORM_CA_CERT_FILE` replaces the API's `SENSOR_CA_CERT_FILE`, `DB_MAX_IDLE_CONNS` defaults to `DB_MAX_OPEN_CONNS`, stage streaming on by default, the CTEM-ID catalog table and download are removed, an organization maximum API key lifetime (90 days), sign-in sessions from another organization's identity provider are narrowed. |
| v0.15.x | v0.15.6, v0.16.x and v0.17.0 | [From v0.15 to v0.17](#from-v015-to-v017) below: a new migration runner (takes over on its first run; roll back the API, never the migration job), the platform version comes from the release tag, no `admin-cli` image, the vulnerability feed moves to `openctemio/vulnfeed-bundles`, a database role script re-run with `DB_ADMIN_USER`, queued sensor segments sealed at rest. |
| v0.12.x | v0.13.0 to v0.15.5 | [From v0.12 to v0.15.5](#from-v012-to-v0155) below: audit archives move to the storage provider, API contract changes (ingest answers 202, strict findings filters, task versions), SAML and OIDC provider requirements, retired scan and rule source features, per-integration webhook URLs. |
| v0.11.x | v0.12.0 and later | [From v0.11 to v0.12.0](#from-v011-to-v0120) below: signed jobs on by default (a job signer is required in production), `AI_TRIAGE_ENABLED` removed, campaigns hold tasks. |
| v0.10.x | v0.11.0 | [From v0.10 to v0.11.0](#from-v010-to-v0110) below: additive migrations, an audit sink rule for managed services (v0.11 to v0.21 only), re-run of the database role script, console pages moved, second super admin approvals. |
| v0.9.x | v0.10.x | [From v0.9 to v0.10](#from-v09-to-v010) below: the platform console becomes its own service on its own site, new required settings, removed variables, migrations that need the API stopped. Plan a maintenance window. |
| v0.8.0 | v0.9.0 | [Upgrading from v0.8.0 to v0.9.0](https://github.com/openctemio/openctem/blob/develop/server/docs/operations/upgrade-v0.8-to-v0.9.md): two migration hops, new image names, sensor protocol v1 removed, access and permission changes. Plan a maintenance window. |

Cross one minor version at a time (v0.9.x to v0.10.1, then to v0.11.0, then onward to
v0.12.0 and the later releases), with a backup before each step.

### Ingest: uploads are applied in the background

This applies to v0.15.0, the release that contains the ingest queue
changes. The migrations only add columns and tables; deploy the API and its workers
together. Then check:

- **API clients see `202`.** `POST /api/v1/ci/runs/{id}/results` and a committed
  `POST /api/v1/findings/imports` no longer apply the report in the request. They answer
  `202` (an `upload_id` or the receipt's id, and a `Location`), and the ingest worker applies
  the report. A client that read the counts from the `201` body must read the `Location`, or
  `GET /api/v1/ci/runs/{id}/results/{report_id}?wait=10` and
  `GET /api/v1/findings/imports/{id}/result?wait=10`. A dry run still answers `200`.
- **The CI gate can answer `503 INGEST_PENDING`** with `Retry-After` while uploads are applied,
  and fails a run with `upload_not_applied` when an upload could not be applied. `openctem-ci`
  retries for `OPENCTEM_GATE_WAIT` (default 10 minutes); update it so it also reads the upload's
  result. An older one keeps working, but its log shows results the platform has already decided.
- **Back-pressure.** Past `INGEST_MAX_PENDING_PER_TENANT` unfinished jobs an upload gets
  `429 INGEST_QUEUE_FULL` with `Retry-After`; when the queue depth cannot be read it gets `503`
  (sensor segments used to be accepted).
- **A second database pool.** The ingest worker writes through its own pool of
  `DB_INGEST_MAX_CONNS` connections (default 8), apart from `DB_MAX_OPEN_CONNS`. Check that
  PostgreSQL's `max_connections` covers both pools on every server, with room for the other
  clients. New settings: `INGEST_WORKERS` (4) and `INGEST_MAX_RUNNING_PER_TENANT` (2).
- **Uploads are stored encrypted** with a key derived from `APP_ENCRYPTION_KEY` until applied;
  keep that key as for any other encrypted data. An upload that fails for good with a fixed
  code is deleted at once; one that ran out of retries (`apply_failed`) is kept 7 days so the
  same upload sent again can be retried.
- **Imports run with the uploader's rights at apply time.** A member removed or suspended
  while the upload waited is refused (`uploader_not_permitted`); a demoted administrator
  imports with the member's data scope.
- **Quarantine.** A quarantined sensor report is marked accepted only after it was applied.
- **Retention.** A new hourly job deletes applied uploads and finished jobs (after 30 days).

See [Ingesting results](../api/ingest.md).

### From v0.35 to v0.36

Go from v0.35.2 straight to v0.36.1. v0.36.0 has a tag but no images were published for it.
v0.36.1 contains all of v0.36.0, so everything in this section applies. From v0.35.2 you can also go
straight to v0.36.2: then read [From v0.36.1 to v0.36.2](#from-v0361-to-v0362) too.

**Before you upgrade with Docker Compose,** look in `.env` for `INGEST_*`, `DB_MAX_OPEN_CONNS`,
`DB_MAX_IDLE_CONNS` and `DB_INGEST_MAX_CONNS`. They now reach the API. A value that had no effect
until now takes effect, and the API does not start on a value it cannot read, such as
`INGEST_WORKERS=four`. `INGEST_COVERAGE_AUTO_RESOLVE`, `INGEST_SOURCE_RESOLVE` and `INGEST_VEX`
decide what scan results may close.

Upgrade as usual ([Docker Compose](#docker-compose)). The migrations add tables, columns and
indexes. Indexes of large tables are built without blocking writes, and the API can stay up. If
the upgrade reports a lock timeout, run it again when the installation is less busy. If the API
and the migrations use different database roles, run this release's `least-privilege-roles.sql`
again afterwards.

The Compose install's sensor becomes v0.45.0. Sensors that already run keep working. The
one-line [install command](../sensors/index.md) needs sensor v0.45.0 or later.

**Behaviour that changes**

| What | From v0.36.1 | What to do |
|---|---|---|
| Out-of-scope assets and findings | Lists and counts leave out assets that are not yours, retired or archived, and their findings. The page says how many are hidden. An asset that only must not be scanned stays, marked **Do not scan**. Totals and fixed counts on dashboards can go down, although no finding changed. | Nothing in the console: choose **Show** to see them. |
| API clients that read assets or findings | `GET /api/v1/assets` and the findings endpoints leave out-of-scope items out by default. | Send `out_of_scope=include` for the old result. A client that asks for changes (`updated_at_gte`) must send it. |
| Who verifies a fix | A person verifies a fix only when another person marked it applied. A retest or a scan can still confirm it. | Nothing. |
| GitHub issues created by workflows | They follow a create policy, as Jira does. By default a finding below Medium severity and below P2 gets no issue (known exploited ones always do), and at most 200 issues a day are filed per connection. | To file more, choose **When to create issues** in the menu of the GitHub connection (**Settings > Integrations > Source control**) and lower the severity or raise the daily limit. |
| Jira connections | A good connection test now proves the login. Before, a connection with a wrong e-mail or token could show as connected. | Choose **Test connection** once for each Jira connection. |
| Jira connections | **Changes to Jira** has two switches: finding moves move the ticket, and check results are posted as comments. The upgrade keeps what each connection does today. | Look at the switches of each connection and turn off what you do not want. |
| Jira settings over the API | `ticketing.sync_enabled` in a connection's config is refused with 400, and the answer names the new address. | Use `PUT /api/v1/integrations/{id}/ticket-sync`. |
| Jira Priority | New mappings and new tickets take Priority from the priority class (P0 to P3). | Check your field mapping. |
| Scripts that replace the ticket route table | `PUT /api/v1/integrations/ticket-routes` needs a signed-in user session. With an API key it answers 403 `STEP_UP_UNAVAILABLE`. | Replace the table from a signed-in session. Reading it is unchanged. |
| SCIM role groups | A person who leaves the group that gave their role, and is in no other role group, becomes **Viewer**. Before, only administrators were lowered, to Member. Nobody's role changes at the upgrade itself. | Check the group role mappings before the next change in your directory. |
| GitLab projects above the limit | When a connection has accepted 500 projects of a group, or 2,000 in all, a further new project waits for approval. Projects already accepted are not affected. | Approve waiting projects or their group. |
| DNS checks | A name server with a private address is not asked. | Where the asset's **Coverage** says **Not checked**, it names the name server. |
| AI assistants over MCP | The limit of 3,600 requests an hour also counts per person, over all their connected applications. | Nothing, unless one person runs several busy applications. |
| AI triage | A model gets 5 requests at the same time (2 for an OpenAI-compatible server) and the others wait. One call may take 60 seconds (was 30). | Change **Requests at the same time** in **Settings > AI > AI settings** if your model can take more. |
| Mail servers | OpenCTEM also signs in with LOGIN, for example to Microsoft 365. A server that does not list its sign-in methods gets no user name and password. | If a test e-mail says so, use port 587 with STARTTLS. |
| Content packs | With feeds delivered through a relay sensor, importing a pack from a URL is refused. | Upload the file. |
| Campaign dates | A fix campaign with a due date before its start date is refused. | Correct the dates. |
| Two-factor codes | Screens say **backup codes** instead of recovery codes. The codes are the same. | Nothing. |
| Fixer and Fix lead | Two new built-in roles for people who fix findings. No member changes role. From v0.38.2 they are called Remediator and Remediation lead. | Give them where they fit. |
| CI gate | **Fail the job when the platform cannot be reached** needs a CI runner release newer than v0.7.1. | Update the runner before you turn it on. |
| Scans with targets by tag or filter | Versions before v0.36.1 do not know the rule. | If you go back to an older release, set the targets of such scans again. |
| Open invitations | At most 500 per organization. | A platform administrator can change the limit under **Limits**. |

**After the upgrade**

- A DNS check that could not be made no longer counts as a failure of the asset, and a look-alike
  domain with incomplete answers is checked again and keeps its last known answer.
- Expiring and expired domains are now exposures. The first run reports the domains that already
  expire soon.
- The platform stores which assets are [out of scope](../scanning/scope.md). The first passes
  set this in the background. `SCOPE_HIDE_OUT_OF_SCOPE=false` turns the stored state off.

### From v0.25 to v0.26

v0.26.0 has one migration, `20261127204037_control_test_canonical_frameworks`. It only
changes the text of the framework name stored on control tests to its standard form ("cis",
"CIS" and "CIS Controls" become one name); no table or column is added, removed or changed.
It runs by itself in the migrate step.

- **Outbound calls never reach the platform's own services.** A private range you opened for
  webhooks and integrations (the environment variable `OPENCTEM_HTTPSEC_ALLOW_PRIVATE_CIDRS`, or
  **Settings > Private networks**) applies to every organization. The platform's own services inside
  such a range (database, cache, web, gateway, admin console and the API itself) are now refused
  like loopback and cloud metadata: the server looks up their hosts when it starts and every
  minute, and no opened range unlocks them. Add more hosts to refuse in
  `OPENCTEM_HTTPSEC_PLATFORM_HOSTS`. If an integration on a single-host install points at a
  service that runs on the API's own address, move that service to another address. The private
  network check in the console names the reason ("one of the platform's own services").
- **Refresh token grace needs the browser's client binding.** A refresh token presented again
  right after it was rotated gets its successor only with the same browser and the browser's
  client binding, which the web console sends by itself. A script that posts a refresh token in
  the request body gets no grace, and a copied token ends the session like any other reuse.
  Open or switch an organization (`/auth/token`) uses a grace of at most 5 seconds;
  `AUTH_REFRESH_REUSE_GRACE` still sets the grace of `/auth/refresh`.
- **Address range filters are bounded.** An asset or findings address filter, a saved view or a
  group rule on a range wider than a /8 of IPv4 or a /32 of IPv6 (for example `0.0.0.0/0`) is
  refused with `400`, and one filter holds at most 50 addresses or ranges
  ([Filter by IP address or range](../user-guide/04-discovery.md#filter-by-ip-address-or-range)).
  A group rule saved earlier with a wider range keeps working; narrow it before you save it
  again.
- **Scope ledger.** If you upgraded with scope already in effect and still run
  `SIGNER_LEDGER=audit`, run the ledger bootstrap before you switch to `enforce`, or jobs for
  that scope are refused. A ledger that recorded changes in `audit` needs the bootstrap with
  `-replace`. The API's warning about scope the ledger does not hold now names both ways out.
- **Vulnerability feed address test.** **Test fetch** is audited (`platform.vulnfeed_sources_tested`)
  and answers each address only with **Verified**, `blocked_address`, `not_verified` or
  `not_configured`. It no longer tells which public hosts answer or with what status; the
  precise cause is in the server log.
- **Counts follow the list.** The sidebar's asset and finding counts, the Business impact tiles
  and the business unit counts now equal what the list shows. `GET /api/v1/assets/stats` takes
  the list's `attribution` filter, and `GET /api/v1/findings/quick-views` takes `practice`
  (default: vulnerabilities). A script that compared these counts with older numbers sees the
  difference.
- **API additions.** `GET /api/v1/easm/summary` `top_risks` rows carry `count` and `assets`;
  `GET /api/v1/easm/changes` takes `grouped=true`; the filter-based verify and reject-fix actions
  report each refused finding (`refused`, `reasons`, `rows`); the maturity trend adds
  `detail_code`; the EPSS answer leaves out `percentile` when the feed has none. A refused
  `POST /api/v1/scans/{id}/trigger` no longer creates a blocked run, and threat model generation
  answers `503 BUSY` when four already run for the organization.

### From v0.24.0 or v0.24.1 to v0.24.2

v0.24.2 is a security hotfix. It has three migrations. All three only add data (no table,
column or row is removed or rewritten), so you can still roll back to v0.24.1.

| Migration | What it does |
|---|---|
| `20261126022931_attack_paths_read_permission` | Adds the `attack_surface:paths:read` permission and gives it to the owner, admin and member roles and to every custom role that has `assets:read`. The viewer role does not get it. |
| `20261126024604_saml_connection_addresses` | Freezes each existing SAML configuration's current address and adds the table for the new connection addresses. |
| `20261126054521_users_organization_sso_sign_in` | Records, per account, the first organization single sign-on that signed it in, filled from existing SSO identities. |

- **Before upgrading, check your SAML organizations.** An organization that uses SAML may have
  given up its slug (by renaming) and another organization may have taken that slug since the
  identity provider was configured. The identity provider still posts to the old slug address,
  and the upgrade freezes that address to the organization that holds the slug when the
  migration runs. Fix such a case by recreating the affected SAML configuration after the
  upgrade and registering its new address at the identity provider.
- **Existing SAML connections keep working.** Their current address is frozen, survives a
  rename, is deprecated and logs a warning at each sign-in. To move one to a permanent address,
  recreate the configuration and upload its new metadata to the identity provider
  ([SAML 2.0](../identity/sso-saml.md#set-it-up-in-the-console)).
- **Attack paths.** For a few minutes after the upgrade a signed-in member may get 403 on the
  attack-path pages, until their cached permissions refresh or they sign in again. An API key
  that should read attack paths needs the new scope, and an MCP application asks for
  `mcp:paths.read`.
- **Role changes and invitations need a recent sign-in.** A script that creates users, sends
  invitations or grants roles through a user session must handle `403 STEP_UP_REQUIRED`.
- **Vulnerability feed.** The default stale limit for KEV is now 12 hours (it was 6). Feed
  variables you set in `.env` (`VULNFEED_BASE_URL`, `VULNFEED_MIRRORS`, `VULNFEED_BUNDLE_DIR`,
  `VULNFEED_ROOT_KEY_ID` and the feed proxy settings) now reach the API with Docker Compose, so
  check them on **Sensors and scanning > Threat intelligence** after the upgrade
  ([Set up the vulnerability feed](vulnerability-feed-setup.md)).

### From v0.23 to v0.24

This section covers the vulnerability feed only; for every change of the release see the
release pages in the table above.

- **KEV and EPSS come only from the signed vulnerability feed.** The platform no longer calls
  `www.cisa.gov`, `raw.githubusercontent.com` or `epss.empiricalsecurity.com`, and the console
  setting "Where KEV and EPSS come from" is gone. An installation that does not receive the
  vulnerability feed **no longer gets KEV or EPSS**. Before you upgrade, check
  **Sensors and scanning > Threat intelligence**: the vulnerability bundle card must show **Up to date**. If it
  does not, set the feed up first ([Set up the vulnerability feed](vulnerability-feed-setup.md)).
- **A banner for every user.** While any of the three feeds (catalog, KEV, EPSS) was never loaded
  or is older than its limit (12 hours, 6 hours, 36 hours), every signed-in user sees a banner
  that cannot be dismissed, and the platform administrators are alerted by e-mail and the alert
  webhook. The catalog counts as stale after 12 hours (was 72) and EPSS after 36 hours (was 48).
- **Firewall.** Once the feed works, remove the rules for `www.cisa.gov`,
  `raw.githubusercontent.com` and `epss.empiricalsecurity.com`. Keep `github.com`,
  `release-assets.githubusercontent.com` and `objects.githubusercontent.com` on 443 for the API
  (direct mode) or for the relay sensor's host.
- **Relay mode.** The relay's own 48-hour "feed out of date" alert is replaced by the freshness
  check, which covers every mode. "No relay sensor online" and failed rounds still alert.
- **Monitoring.** New metric `openctem_feed_freshness_alerts{code}` and Prometheus rule
  `FeedFreshness`; with your own rules file, copy the rule from
  `deploy/observability/prometheus/rules/openctem.yml`.

### From v0.22 to v0.23

v0.23.0 has 9 migrations. They add columns, tables and indexes; none rewrites stored data, and one
background copy of asset addresses runs after the upgrade (below). Take a backup first
([Backup and restore](backup-restore.md)) and upgrade the platform **before** the sensors.
Every change of the release, upgrade notes first: {% include release-link.html v="v0.23.0" text="What changed in v0.23.0" %}.

**Before you start the new release**

- **The server image is `ghcr.io/openctemio/openctem-server`.** The server (API) image was
  published as `ghcr.io/openctemio/openctem-api` up to v0.22.x; that repository keeps every tag up
  to v0.22.x and receives no new ones, and nothing is copied under the old name. The image is signed
  by the same release workflow as before and nothing else about it changes. What to change:
  - *Docker Compose:* take the Compose files of the new release as usual; they default to the new
    name. If your `.env` sets `API_IMAGE=ghcr.io/openctemio/openctem-api` (or a mirror path ending in
    `/openctem-api`), change that line to `.../openctem-server` **before** you set `OPENCTEM_VERSION`
    to v0.23.0, or the pull fails with "not found".
  - *Helm:* chart 0.43.0 changes the default `api.image.repository` to
    `ghcr.io/openctemio/openctem-server`. If your values set `api.image.repository` to the old name,
    change it. With `global.imageRegistry` the image is looked up as `<registry>/openctem-server`.
  - *Ansible kit:* nothing to do; the kit's release entry pins the new image by digest.
  - *All-in-one image:* no change (`ghcr.io/openctemio/openctem`).
  - *Private registries and air-gapped sites:* mirror the new release with its own
    `mirror-images.sh`, which copies `openctem-server` (`mirror-images.sh server-image <version>`
    prints the image name for any release, so mirroring an older release still copies
    `openctem-api`). A Harbor replication rule made from `replication-rule-openctem.json` must add
    `openctem-server` to its name filter (the template lists both names). The offline bundle lists the
    image as `openctem-server` (`openctem-image-openctem-server-<version>.oci.tar`). Admission policies,
    registry allow-lists and signature policies that name `openctem-api` need the new name too.
    See [Air-gapped install](../install/air-gapped.md).
  - The Prometheus job label `openctem-api` and the Kubernetes resource names are not images and do
    not change.
- **PostgreSQL 17.12.** Upgrade your PostgreSQL 17 server to 17.12 and restart it, as described in
  [Security advisories: database patch releases](#security-advisories-database-patch-releases).

**After the upgrade**

- **Asset address backfill.** Range filters now read a table of each asset's recorded addresses. The
  first migration creates it; the second copies the addresses of existing assets in batches of 2000
  assets, each its own transaction, so asset writes keep going (it took about 2 minutes on 1.35
  million assets). Until it ends, a range filter can miss an asset that existed before the upgrade and
  was not written since.
- **Review smart asset groups that use an IP range rule (`in_cidr`).** They now match a host by the
  addresses it has recorded, not only by its name, so a group can gain members at its next evaluation
  (the change is in the group's member history). A team whose data scope comes from such a group sees
  those hosts and their findings too.
- **Findings have a verification state** (`unchecked`, `held`, `verified`, `not_reproduced`). Every
  existing finding is `unchecked`. Held findings stay out of scores, SLA escalation, notifications and
  tickets until they are checked: see
  [Held findings](../user-guide/05-exposures-and-findings.md#held-findings).
- **Feed alert.** A new `FeedStale` Prometheus alert and two feed metrics report an intelligence feed
  that keeps failing. If you keep your own rules file, copy the `FeedStale` rule from
  `deploy/observability/prometheus/rules/openctem.yml` ([Monitoring](monitoring.md#feed-freshness)).
- **Analysis jobs reach only a dedicated grant.** A job of the new `analyze` type is handed only to a
  sensor on the `ai-worker` grant profile. A sensor on the `legacy-broad` grant that advertised an
  `analyze.<kind>` capability no longer receives one. No action unless you ran such a sensor on purpose.
- **Database roles.** The role script (`least-privilege-roles.sql`) now also takes write access to the
  migration tracking tables away from the application role in every application schema, and its check
  fails if the role can still write one. The Compose `db-roles` job applies it on every `up`; with a
  database you manage, run it as in [Upgrading to a new release](../install/docker-compose.md#upgrading-to-a-new-release).

New in the same release: a [one-command Compose install](../install/docker-compose.md#one-command-install)
from a signed bundle, `openctem-compose-<version>.tar.gz`, attached to the release.

### From v0.21 to v0.22

**Before upgrading to v0.22.0 or later: unset every `ADMIN_AUDIT_SINK*` setting.** This applies
to every upgrade that starts below v0.22.0, whatever the target release.

From v0.22.0 this build does not support the settings that streamed the platform administrators'
audit log to an external destination: `ADMIN_AUDIT_SINK`, `ADMIN_AUDIT_SINK_SECRET`,
`ADMIN_AUDIT_SINK_SYSLOG_CA_FILE`, `ADMIN_AUDIT_SINK_SYSLOG_CLIENT_CERT`,
`ADMIN_AUDIT_SINK_SYSLOG_CLIENT_KEY` and `ADMIN_AUDIT_SINK_HEAD_INTERVAL`. A server refuses to
start while one of them has a value, so that a copy you rely on never stops unnoticed. The log
line `refusing to start` names the first setting it found, never its value:

```text
ADMIN_AUDIT_SINK is set, but its feature is provided by an extension in this release and this build has none that declares it: unset it, or run a build that includes it
```

Remove the settings before you start the new release:

| Installation | Where to remove them |
|---|---|
| Docker Compose | `.env` and `docker-compose.override.yml` (or any other override file) |
| All-in-one image | `openctem.env` |
| Kubernetes (Helm) | `api.extraEnv`, and the Secret or ConfigMap that `api.extraEnvFrom` names |
| Ansible kit | Unset `openctem_admin_audit_sink` in the same run that upgrades. The kit's checks stop the run, before anything changes, while it is set or while a compose override or extra env file on the server still sets an `ADMIN_AUDIT_SINK*` variable ([Ansible](../install/ansible.md#hosted-service)) |

What else changes with it:

- `MANAGED_SERVICE=true` no longer requires a sink. Keep `MANAGED_SERVICE` as it is.
- Copies already written are not touched: a file copy (`admin-audit.jsonl`) stays on disk and
  a receiver keeps its records. Keep them for as long as you need them as evidence
  ([Backup and restore](backup-restore.md)).
- The administrators' audit log itself is unchanged: the tamper-evident hash chain, its
  verification (`bootstrap-admin verify-audit`), the **Admin activity** views and the export stay.
  [Audit log](../security/audit-log.md#the-administrators-audit-log) describes how to keep
  evidence outside the database with them.
- There is no migration for this change; the schema keeps the table
  `admin_audit_forward_cursor`.

Source: `server/CHANGELOG.md`, section v0.22.0 (upgrade notes).

### From v0.20 to v0.21

v0.21.0 has 59 migrations. They add tables and columns; two rewrite stored data in place
(decoded scope path exclusion prefixes, service kinds) and none drops a table. Take a backup
first ([Backup and restore](backup-restore.md)) and upgrade the platform **before** the sensors.
Every change of the release, upgrade notes first: {% include release-link.html v="v0.21.0" text="What changed in v0.21.0" %}.

**Before you start the new release**

- **Unset `CERT_MONITOR_FEED_URL`, `CERT_MONITOR_CERTSPOTTER_URL` and
  `CERT_MONITOR_CERTSPOTTER_KEY`.** The API refuses to start while one is set. The platform makes
  no Certificate Transparency request any more: a platform (shared) sensor with a pinned job
  signer answers the lookups (`lookup.ct@1`), and its host settings `SENSOR_CT_CRTSH_URL`,
  `SENSOR_CT_CERTSPOTTER_URL` and `SENSOR_CT_CERTSPOTTER_KEY` replace them. Without such a
  sensor, Certificate Transparency monitoring stays off and says why
  ([Certificates](../how-it-works/attack-surface/certificates.md)). Move any allow-list entry for
  `crt.sh` and `api.certspotter.com` from the API host to that sensor's host.
- **A control plane that sends `sso.connections` or `sso.enforcement` in `denied_features`** is
  refused: the two named features are removed (SSO is never withheld) and the number of
  connections is the limit `sso_connections`.

**After the upgrade**

- **Sensors.** Upgrade sensors after the platform, to {{ site.data.versions.sensor }}:
  - Sensors v0.38 and later fetch each task's credentials (tool keys, proxy pool credentials)
    from the sealed task-secrets route, which this release is the first to serve. The old
    egress-credentials route is removed, so a v0.37 sensor gets no proxy pool credentials from
    v0.21.0: move pools that need credentials to v0.38 or later.
  - A sensor that authenticates with a bearer key gets no task secrets: pair it again to a
    key-bound identity ([Pairing](../sensors/pairing.md)).
  - New pairings of sensor v0.40 and later need this release (signed pairing answers); against
    an older platform they stop with `pairing_answer_unsigned`. Sensors already paired keep working.
  - Moving a sensor to v0.40 or later: write the seccomp profile again (re-run the install
    snippet, or `openctemio-sensor seccomp-profile` from the new image); the browser tool needs
    the new rule.
  - Before you require scan identification, update sensors to a release that advertises
    `http.identity.required@1` (v0.41); until then required jobs wait.
- **Scans with a credential in their settings** are refused on save (`SCANNER_CONFIG_SECRET`) and
  blocked at trigger. Edit them: keys belong in Settings > Tools and sensors > Tool source keys, which
  reach a sensor only as a sealed per-task secret.
- **API clients** that send keys other than `reason` in a scan trigger's `context` get
  `400 TRIGGER_CONTEXT_REFUSED`.
- **Existing findings.** New operator commands bring stored findings to the new model. Each is a
  dry run by default; review its report, then apply:
  1. `finding-practice -apply` (practice of existing findings; until then they read as `other`);
  2. `compliance-checks -apply -undo <file>` (compliance results become control check states);
  3. `finding-practice -sla -apply -undo <file>` (compliance SLA re-baseline);
  4. `vulnmatch-locations -apply` (one version-match finding per host; `-down` reverts from its journal);
  5. `finding-source-backfill -apply` (each source's own record for existing findings).
- **Closing findings of gone assets** (asset liveness) is off by default: run the asset lifecycle
  dry run and review liveness before you turn it on.
- **Helm.** Chart {{ site.data.versions.chart }} installs {{ site.data.versions.chart_app }}. Its
  bundled sensor requires the tool sandbox and per-task network confinement by default
  (`sensor.sandbox.mode` and `sensor.sandbox.network` are `required`): on nodes that cannot
  confine tasks the sensor fails at start; set both to `auto` to keep the earlier behaviour
  ([Kubernetes](../install/kubernetes.md)).

### From v0.19 to v0.20

v0.20.0, v0.20.1 and v0.20.2 add no migration and no required setting. v0.20.3 adds one
migration, which widens the `findings.cvss_vector` column to 255 characters (it changes the
column definition only, rewrites no rows, and runs with the other migrations on start) and
needs no setting. Take a backup first
([Backup and restore](backup-restore.md)). The point releases carry fixes only.

- **Leaked-secret fingerprints are keyed per organization.** The fingerprint of a leaked
  credential's secret used one install-wide key, so the same password leaked for two
  organizations had the same fingerprint. It is now an HMAC under a key derived from
  `APP_ENCRYPTION_KEY` and the organization. Stored fingerprints are re-keyed on every start
  (idempotent, in batches, recomputed from the sealed value; no schema change). Nothing to do;
  to rehearse, run `encrypt-credentials -dry-run` on a restored backup, and to go back to an
  older build stop the new servers and run `encrypt-credentials -revert-credential-fingerprints`.
- **A scan runs as far as your tools and sensors support.** Creating or saving a scan or a
  workflow is no longer refused for a missing tool or sensor (`WORKFLOW_NOT_RUNNABLE` is
  removed). At run time the step is skipped with a reason and a code, and the run ends
  `partial`. Scripts that read the old refusal codes must read the skip codes instead
  ([Partial runs](../how-it-works/scans/partial-runs.md)).
- **Organizations choose whether leaked secret values are kept** (Settings > Findings and assets > Leaked
  credentials; platform default under System in the console). Unset, a self-managed install
  keeps values as before.
- **Sensors.** v0.20.x does not require a sensor upgrade; stay on sensor v0.37.2 with it. Sensor
  v0.38 and later expect the sealed task-secrets route, which v0.21.0 is the first release to
  serve: upgrade the platform to v0.21 first ([From v0.20 to v0.21](#from-v020-to-v021)).
- **Helm.** Charts up to 0.40.x have `appVersion` v0.19.1; to run v0.20.x set the image tags
  ([Kubernetes](../install/kubernetes.md)).

### From v0.18 to v0.19

v0.19.0 has 8 migrations and v0.19.1 none. None drops a customer table. Take a backup first
([Backup and restore](backup-restore.md)). Read this list, then follow
[Migrating to CTIS 2.0](ctis-2-migration.md) for the window.

- **CTIS 2.0 only.** The platform refuses every CTIS 1.x document on every path (sensor results,
  CI uploads, finding imports, DefectDojo syncs). There is no compatibility layer. Upgrade the
  sensors to v0.36.0 or later, the Tenable connector to v0.2.0, the asset collector to v0.3.0 and
  `openctem-ci` to v0.4.0 together with the platform; older sensors stay connected but show
  "version unsupported" and their results are refused. A CI upload is the document itself: the
  `{"report": ...}` envelope is refused with `400`. A saved import mapping of version 1 must be
  re-saved.
- **Stored data is rewritten on the first start.** Asset names move to their CTIS 2.0 canonical
  form (renames, or merges into the asset that already has the name; renames can be undone with
  `asset-canonical -revert`, merges cannot; `asset-canonical` without flags is a dry run). Findings
  are re-keyed to fingerprint recipe v2 in place, one API replica at a time, with scan auto-resolve
  paused per organization meanwhile. After the upgrade the log shows one
  `finding re-key on start finished` line with `incomplete=0`.
- **Audit log.** The database now chains every audit row and refuses `UPDATE` and `TRUNCATE` of the
  log. Deleting an account or organization keeps the ids in its audit rows.
- **Release feed.** The release feed is signed keyless (Sigstore) in a new format. An instance
  older than v0.19.0 cannot read it and keeps the sensor and SDK versions built into its release.
  No key to configure.
- **Modules.** Settings > Modules no longer lists switches that gated nothing (for example Risk
  Analysis, SBOM Export, Scan Profiles, Business Impact, Crown Jewels). Risk scoring and
  suppressions are always on: an organization that had switched Suppressions off has its approved
  suppression rules set to expired by the migration and must approve them again. AI triage stays
  off for an organization that had switched it off (its AI settings now hold the choice).
- **Feeds.** Optional: `OPENCTEM_HTTPSEC_FEED_PROXY` and `OPENCTEM_HTTPSEC_FEED_NO_PROXY` send the
  platform's own feed downloads through a corporate proxy, and the feed relay lets a platform
  sensor fetch them so the platform needs no outbound access
  ([feeds](feeds.md)). An existing installation keeps direct delivery until an administrator
  selects relay mode. Backups may skip the `feed_relay_files` table.
- **E-mail.** The platform mail server accepts an internal CA certificate
  (**Settings > Email**, `BOOTSTRAP_SMTP_CA_FILE` for `bootstrap-admin`), a failed test e-mail
  names its cause, and the test is limited to 5 per minute per administrator. Transactional
  e-mails are sent in English or Vietnamese by the recipient's language.
- **Active scanning.** A new named feature `active_scanning` lets a hosted control plane deny
  active scans per organization; self-hosted installations are unaffected (allowed unless denied).
- **Step-up.** A step-up code can be used once per time step: a second use answers
  `403 STEP_UP_CODE_USED`. Scripts that reuse one code for several privileged calls must wait for
  the next code.
- **Logs.** Request log lines carry `user_id` and `tenant_id` (or `admin_id`) once authenticated.

### From v0.17 to v0.18.0

v0.18.0 has 24 migrations. One drops a table (`ctem_id_catalog`, a downloaded copy of public
reference data with no organization data); the others add tables, columns with constant defaults
and indexes, and need no maintenance window. What an operator or an API client has to act on:

- **Rename `SENSOR_CA_CERT_FILE` to `PLATFORM_CA_CERT_FILE`** in the API's environment (the bundled
  `docker-compose.yml` does it already). The old name is still read when the new one is unset, with
  a warning at startup. On a sensor host `SENSOR_CA_CERT_FILE` keeps its meaning. With the CA set,
  every install command pins its root (`SENSOR_CA_SHA256`), and `GET /api/v1/sensors/platform-ca`
  serves the bundle (see [Pairing](../sensors/pairing.md)).
- **`DB_MAX_IDLE_CONNS` now defaults to `DB_MAX_OPEN_CONNS`** (25) instead of 5, so bursts of
  requests no longer close and reopen connections. PostgreSQL may now hold up to
  `DB_MAX_OPEN_CONNS` idle connections from each API replica: check `max_connections`, or set
  `DB_MAX_IDLE_CONNS` explicitly to keep the old behaviour.
- **Stage streaming is on by default**: a chained workflow step starts on the results of each
  finished task of its predecessor instead of waiting for the whole step.
  `SCAN_STAGE_STREAMING=false` restores the barrier everywhere; `stage_barrier: true` in a workflow's
  settings restores it for that workflow (see [Stage streaming](../scanning/stage-streaming.md)).
- **CTEM-ID.** The daily catalog download, `CTEM_ID_FEED_URL`, `GET /api/v1/ctem-ids` and
  `PUT /api/v1/exposures/{id}/ctem-id` are removed; the code is derived from the platform's own
  data, and the exposure field `ctem_id` becomes an object. Remove `CTEM_ID_FEED_URL` if set (it is
  ignored).
- **API key lifetime.** Each organization has a maximum API key lifetime, 90 days by default
  (**Settings > People > API keys**). Existing keys keep their expiry; one minted for longer is flagged
  **Over the maximum**. Automation that creates keys with a longer `expires_in_days` gets `400`.
- **Sign-in across organizations.** A session from organization A's single sign-on opens another
  organization only when that organization trusts A as the member's home organization, or when the
  account has no sign-in of its own; otherwise `403 OWN_SIGN_IN_REQUIRED`. A Google or Microsoft
  sign-in of an identity created by the organization's sign-on is refused with
  `409 OAUTH_USE_ORG_SSO`, and a session without an organization reaches only the account routes
  (`401 TENANT_REQUIRED`). See [Why was I refused?](../identity/access/refusals.md).
- **Entra ID.** An organization's Entra ID sign-in is pinned to its directory, and SAML sign-ins
  from Entra ID are keyed on the Entra object id (see [Entra ID](../identity/sso-entra-id.md) and
  [SAML](../identity/sso-saml.md)).
- **Certificate Transparency** no longer promotes a name that resolves to an excluded dedicated
  address. Names behind a shared CDN edge are still promoted.
- New optional settings: `AUTH_REFRESH_REUSE_GRACE` (default 30 s: parallel requests that present
  a just-rotated refresh token get its successor instead of ending the session) and, for the job
  signer, `SIGNER_FEED_ORIGINS` (only for a feed relay, which arrives in v0.19.0).

### From v0.15 to v0.17

Cross the minor versions one at a time (v0.15.6, then v0.16.1, then v0.17.0 once it is
published), with a backup before each step. The lists below name what an operator or an API
client has to act on, by the release that introduced it.

**v0.15.6** (no migrations)

- Scan settings no longer read long host names as secrets, so quick and continuous coverage
  scans of such names are no longer withheld from sensors whose grant forbids credentials.
  Nothing to do. It is the last release that publishes the `admin-cli` image.

**v0.16.0** (37 migrations; one drops a column that was never read,
`tenant_tool_configs.custom_wordlists`)

- **New migration runner.** The migrations image, the all-in-one image and the binary and
  air-gap archives run `openctem-migrate` instead of golang-migrate, with the same commands and
  arguments. It records every applied migration in `schema_migrations_applied` and applies every
  shipped migration the database lacks, so a migration merged late is never skipped. Its first
  run takes the database over: it records the migrations of the release the database was at and
  writes a fence version into `schema_migrations`. After that, **an older migrations image
  refuses the database**: to roll back, roll back the API image, never the migration job. A
  database no release matches (a development build, or one golang-migrate left dirty) is refused
  until you list its applied versions with `-assume-applied FILE` (see
  [Migrations](troubleshooting.md#migrations)). `force V` now records migration V as applied and
  `force -1` only clears the dirty flag.
- **Re-run the database role script** (`least-privilege-roles.sql`): it creates
  `schema_migrations_applied` read-only for the app role, and grants the new console tables to
  the console role (`DB_ADMIN_USER`). The Compose stack (`db-grants`), the chart and the Ansible
  kit do it; an installation that applies grants by hand runs it after migrating, or the console
  answers `503`.
- **The platform version comes from the tag.** The Compose files no longer carry a default
  `OPENCTEM_VERSION`. `./setup.sh` writes it into `.env` (from `--version`, else the release
  checkout). An `.env` written before v0.16.0 may have no `OPENCTEM_VERSION` line: add one
  before `docker compose pull` (the [Docker Compose](#docker-compose) steps below set it).
- **No `admin-cli` image.** Run `bootstrap-admin` from the API image:
  `docker compose run --rm bootstrap-admin ...` with Compose, or a Job with the `{{ site.data.versions.server_image }}`
  image and command `/app/bootstrap-admin` on Kubernetes. Air-gapped mirror lists, the Harbor
  replication rule and the signature policy template no longer name `admin-cli`.
- **Vulnerability feed location.** The default `VULNFEED_BASE_URL` is now
  `https://github.com/openctemio/vulnfeed-bundles/releases` (same host, same pinned root key).
  The old location keeps a verified copy for 30 days after the release. An explicit
  `VULNFEED_BASE_URL` or an air-gapped mirror is used as before.
- **Threat intelligence.** **Sync now** runs in the background: `POST /api/v1/admin/threat-intel/sync`
  answers `202` with one result per feed, and the admin status route returns a computed `state`
  per feed instead of `last_sync_status`, `records_synced` and `next_sync_at` (the organization
  routes keep those). A new console setting chooses where KEV and EPSS come from; nothing changes
  until a super admin sets the source to the signed release (see [Feeds](feeds.md)).
- **Host name checks need DNS from the API host.** The platform now tracks which names no longer
  resolve; the API host needs DNS egress (the scan-zone resolver). A migration clears the stored
  wildcard-only marks; the next resolve run sets them again where they are real.
- **E-mail.** On a hosted service (`MANAGED_SERVICE=true`) an organization's own mail server must
  use port 465, 587 or 2525 with a login and TLS; an existing channel that does not stops sending
  at its next delivery and its owners are told. A new platform setting (default from
  `ORG_EMAIL_RELAY_MODE`) decides whether an organization relay may carry its business mail; existing
  channels have that option off. See [E-mail](../configuration/email.md).
- **Two-factor floor.** A new platform setting sets the lowest two-factor requirement of every
  organization (`AUTH_MFA_FLOOR`, default `admins`). An installation that already had users keeps
  `none` until its operator raises it.
- **Social login** providers are set up in the platform console. `OAUTH_<PROVIDER>_*` variables keep
  working as an override that pins the provider read-only in the console; remove them to manage
  the provider there.
- **Sensors.** Organization enrollment tokens (unattended installs) need sensor v0.27.0 or later;
  older sensors keep pairing interactively ([Pairing and enrollment](../sensors/pairing.md)).
  Proxy pools can be tested from sensors; set `PROXY_TEST_ECHO_URL` if the proxies reach the
  platform at another public origin than `SENSOR_PUBLIC_API_URL` or `APP_URL`
  ([Proxies for scans](../sensors/proxies.md#test-a-pool)).
- **Key rotation** (`rekey`) now also re-encrypts the console's CAPTCHA secret and the alert
  webhook. If you rotated `APP_ENCRYPTION_KEY` on an earlier release and CAPTCHA sign-in steps or alerts stopped, enter those two again.
- **Console API clients.** Platform administrators are invited by e-mail: the response field
  `temporary_password` is replaced by `invitation_emailed`, `invitation_failed`,
  `invitation_url` and `expires_at`. Changing a target mapping needs a `reason`.

**v0.16.1** (1 migration)

- With a console database role (`DB_ADMIN_USER`), console passkeys, recovery codes and support
  sessions move to that role. **Re-run `least-privilege-roles.sql` from v0.16.1 after migrating**
  (Compose `db-grants` and the Ansible kit's v0.16.1 entry do it). Until then, console passkey and
  recovery-code sign-in fail, and on the tenant plane in production the API refuses to start
  while the app role can still write those tables.

**v0.17.0** (13 migrations, none drops a table or a column, one removes a key
from the sign-up policy setting)

- **Queued sensor segments are sealed at rest** with the organization's key. Do not run API
  workers of v0.16.x next to v0.17.0: an older worker cannot open a sealed segment. Single-replica
  and Compose installs (stop, then start) need nothing. During an `APP_ENCRYPTION_KEY` rotation,
  keep the previous key until the ingest queue has drained. Segments already queued in clear text
  are sealed in place by the worker.
- **Closing findings.** `INGEST_COVERAGE_AUTO_RESOLVE` keeps its value (default `dry_run`, which
  closes nothing). With `enforce` (alias `tenant`), coverage auto-resolve follows each
  organization's closing mode: existing organizations read as `review`, so nothing closes by
  itself until an organization chooses its closing mode (see
  [Closing findings](../user-guide/closing-findings.md)).
- **Segmented sensor reports** committed without a verified manifest (sensors built with an older
  SDK) no longer close findings by absence. Single-segment reports are unaffected.
- **Social sign-in** never links itself to an existing account any more; the migration removes
  that switch from the sign-up policy.
- New optional `EVIDENCE_DAILY_CAP` (finding-evidence records per organization per day; `0` =
  built-in default).

### From v0.12 to v0.15.5

Cross one minor version at a time (v0.13.0, v0.14.0, v0.15.0), with a backup before each
step, and take the newest patch release of the last one (v0.15.5). The sections below list
what an operator or an API client has to act on, by the release that introduced it. A
few migrations (the rule source, automation and Jira issue type changes, and the ones that
drop columns) cannot be read by the previous API: stop the running API before the migration
runs on those steps (see [How upgrades work](#how-upgrades-work)).

**v0.13.0**

- **Audit retention is on by default.** Organization audit entries older than
  `AUDIT_RETENTION_DAYS` (365, the minimum) are archived and pruned from the oldest end of
  each chain. The archives go through the server storage provider (`STORAGE_PROVIDER`, local
  disk or an S3-compatible bucket) in the `audit-archive` namespace. `AUDIT_ARCHIVE_DIR` is no
  longer read: remove it and back up the storage provider like the database, because the
  archive is the only copy of pruned entries. `AUDIT_RETENTION_ENABLED=false` keeps all audit
  history. Nothing is deleted when the archive cannot be written.
- **Database role timeouts.** The API's database role now has `statement_timeout = 60s` and
  `idle_in_transaction_session_timeout = 60s`. Re-run the roles script (the Compose
  `db-roles` job does it on every `up`) and restart the API. A query that runs longer is
  cancelled with SQLSTATE 57014. `app_statement_timeout` and `app_idle_in_transaction_timeout`
  in the script change the limits (`0` turns one off). The bundled PostgreSQL also starts with
  `default_toast_compression=lz4` (`PG_TOAST_COMPRESSION=pglz` restores the old default).
- **Bundled sensor over HTTPS.** `docker-compose.sensor.yml` now points the sensor at
  `https://<OPENCTEM_HOSTNAME>` through the gateway and trusts the gateway's internal CA
  from `./ca`. `OPENCTEM_HOSTNAME` must be a DNS name; run
  `docker compose -f docker-compose.yml -f docker-compose.sensor.yml up -d` again. The
  sensor keeps its identity in `sensor-data`.
- **Off-host backup (optional).** The new overlay `docker-compose.backup.yml` adds WAL
  archiving and encrypted weekly and daily backups through pgBackRest. Nothing changes
  without it.
- **Permissions that custom roles now need.** Bulk finding routes need `findings:status` and
  `findings:assign` (not only `findings:bulk_update`). Reopening a decided finding needs
  `findings:approve`. Creating service accounts needs `service_accounts:manage` (not
  `team:members:write`). Built-in roles already hold them.
- **Finding assignment.** A finding can only be assigned to an active member who can read it
  (generic refusal `this person cannot be assigned this finding`).
- **Task writes carry the task version.** `POST /api/v1/remediation/tasks/{id}/query/run`
  needs a JSON body `{"version": <int>}`; `.../query/auto` and `.../exception` take `version`
  in their bodies; a missing version is `400`, a stale one `409`.
- **Managed scans are read-only.** Editing, scheduling, pausing, deleting or running by hand a
  continuous-coverage or enrichment scan answers `409 SCAN_MANAGED_BY_POLICY`; clone it
  instead.
- **Runs.** Unreachable and skipped targets no longer make a run `partial`; the run API adds
  `unreachable_target_count` and `skipped_target_count`.
- **Risk acceptance.** A one-person organization must invite a second member (or use a false
  positive) to accept a risk.
- **GitHub inbound webhooks.** Each GitHub integration has its own URL,
  `POST /hooks/github-integrations/{integration_id}`, verified with that integration's secret.
  Replace the URL in each GitHub repository or organization webhook; other integrations than
  the first need a secret generated.
- **Secret findings.** Findings stored before the release keep a fingerprint derived from a
  masked value until you run `refingerprint -reset-mask-secret-fingerprints` in the API
  container (dry run by default, counts per tenant only). See "Secret fingerprints derived
  from a mask" in the encryption key rotation guide of the repository.

**v0.14.0**

- **SAML.** Each assertion is accepted once (recorded in Redis; with Redis unreachable the
  sign-in is refused), must carry its own valid signature, and SHA-1 signature or digest
  methods are refused. Switch an identity provider that still signs with RSA-SHA1 to SHA-256,
  and one that encrypts assertions to signed, unencrypted assertions, before upgrading.
  See [Sign-in configuration](../identity/sign-in-configuration.md).
- **Findings API.** Unknown query parameters on `GET /findings`, `/findings/stats`,
  `/findings/groups` and `/findings/export` answer `400 INVALID_FILTER` (they used to be
  ignored). `GET /meta/filters/findings` lists the accepted names. Exports carry a fixed
  allowlist of 40 columns (no evidence, descriptions or secret details), follow the list's
  sort and stop at 10,000 rows (`X-Export-Truncated`).
- **Decisions need a fresh sign-in.** Approving a false positive, accepted risk or exception,
  deleting a finding and bulk-closing findings answer `403 STEP_UP_REQUIRED` unless the
  session stepped up recently. API keys and automation get `403 STEP_UP_UNAVAILABLE`: close
  findings one at a time with `PATCH /api/v1/findings/{id}/status`, or run those decisions
  from a signed-in session.
- **Reachability check.** `POST /api/v1/findings/{id}/validate` needs `findings:verify` (was
  `findings:write`).
- **SLA policies.** A new policy is no longer made the default unless it is the first; the
  default policy cannot be deactivated or deleted (`409 SLA_DEFAULT_POLICY_PROTECTED`). A
  migration keeps only the oldest active default of an organization that had several.
- **Mitigated findings** are not reopened by a new detection.
- **Cross-organization lookups answer 404.** Asset owners and template sources of another
  organization answer `404 NOT_FOUND`, as an unknown id does (was `403`).
- **Dashboards.** The built-in CTEM and Classic dashboard views are removed; `/` shows stored
  dashboards, and a person with none gets a copy of the Overview template.

**v0.15.0**

- **Ingest answers 202.** See [Ingest: uploads are applied in the background](#ingest-uploads-are-applied-in-the-background).
  Scripts that posted to `/api/v1/findings/import` must use `/api/v1/findings/imports`
  (receipts, `ingest_receipts` table); deploy the API and its workers together with the
  migration.
- **`SERVER_WRITE_TIMEOUT`** defaults to `SERVER_REQUEST_TIMEOUT + 5s` (35s, was 15s); the API
  warns at start-up when an explicit value is not above the request timeout.
- **Private egress and open sign-up.** The API refuses to start with
  `OPENCTEM_HTTPSEC_ALLOW_PRIVATE_CIDRS` set together with `SIGNUP_MODE=open`. Unset the
  ranges or use `SIGNUP_MODE=disabled` or `domain`.
- **Clock.** Keep the API host's clock synchronised (for example chrony with
  `makestep 1 -1`): a signed sensor request more than 2 minutes off the server's clock answers `401` with a
  clock-skew problem and the sensor prints the offset.
- **OIDC.** An identity provider that signs id_tokens with RS384 or RS512 must switch to
  RS256, PS256 or ES256. If `OAUTH_GOOGLE_SCOPES` was overridden, it must include `openid`.
- **SCIM tokens** expire 90 days after the migration; rotate them in **Settings > People > Directory
  sync (SCIM)** and paste the new token into the identity provider. A client that creates
  tokens through the API sends `expires_in_days` (1 to 365).
- **Organization email channels** must use port 25, 465, 587 or 2525; the platform relay is
  not restricted.
- **Webhooks.** `event_type` in a generic webhook body is the event's catalogue type
  (`new_finding`, `sensor.offline`, a test delivery is `test`) instead of `notification`, so a
  receiver that matched `notification` must match the catalogue types. Existing webhook
  integrations send unsigned deliveries until their secret is rotated; rotate it and verify
  on the receiver.
- **Scope entries.** Only domain, address, range, CIDR, host, URL (with a concrete host) and
  repository entries authorize active probes. A migration deactivates existing wildcard
  entries of other types (audit event `scope_target.deactivated`, no in-app notice): tell
  affected organizations. Probes that relied on them stop until a domain, address or network
  entry covers them.
- **Rule sources.** Template sources become rule sources (`/api/v1/content-sources`); the
  `/api/v1/template-sources` API, s3 and http sources and ssh git URLs are removed. The
  migration carries https git sources of the nuclei and semgrep kinds over and drops the
  others, including gitleaks and betterleaks git sources: list them before upgrading and enter
  each carried-over source's credential again. Stop the API during the migration.
- **Automations.** The `schedule`, `finding_age`, `finding_updated` and `webhook` triggers,
  the `assign_team`, `update_priority`, `run_script`, `http_request` and `trigger_pipeline`
  actions and the `pagerduty` notification are removed (`400 UNSUPPORTED_WORKFLOW_FEATURE`);
  automations that used them are switched off (`disabled_reason = uses_removed_type`), not
  deleted. New automations start in simulate and go live when published; automations that were
  on become version 1 and stay live. Stop the old API before migrating; clients that request
  scopes by id use the new ids.
- **API changes.** `PUT /api/v1/organization/settings/finding-approvals` is removed: send the
  same body with `PATCH`. Findings `q` search matches title, file path, rule id, CVE id and
  asset name (not the description; use `description_contains`). An enabled proxy pool must
  hold a proxy (`400 PROXY_POOL_NEEDS_ENDPOINT`).
- **Scans and assets.** Active scans of a wildcard or asset group skip names the platform has
  never seen resolving (`include_unresolved` hands them over). An asset without an open
  finding scores 0 in every risk model. Assets go stale on their last sighting only: expect
  one batch of stale transitions after the upgrade. A finding seen again after a fix reopens
  as `new` or `confirmed` by what it was.
- **Search indexes.** Migrations `003319` to `003322` build trigram indexes with
  `CREATE INDEX CONCURRENTLY`; on a large database the migrate step takes as long as the
  builds.
- **Re-link older findings (optional).** Run `refingerprint -links -apply` (after a dry run
  without `-apply`) in the API container to link same-issue findings stored before the
  release, and `refingerprint -vuln-aliases -apply` after the feed publishes its first alias
  map.

**v0.15.2 to v0.15.5**

- **v0.15.2** pins the release feed key, so version and advisory checks, the Software
  updates import and sensor install snippets work. Fixes for social login (v0.15.2 and
  v0.15.3) and for the invitation two-factor step (v0.15.4) need no action.
- **v0.15.5** makes ownership confirmation and the verified-domain requirement apply only to
  jobs on platform sensors of a hosted service (`MANAGED_SERVICE=true`). On self-hosted
  installs and on an organization's own sensors, discovered assets are treated as authorized
  and a wildcard-only name covered by an active scope entry is scanned; rejected assets,
  scope exclusions and the deny list still refuse.

### From v0.11 to v0.12.0

Apply the steps below once, when you cross v0.12.0. The later releases have
their own steps in [From v0.12 to v0.15.5](#from-v012-to-v0155).

- **Signed jobs are on by default.** The Compose file now runs the job signer
  (`signer`) and sets `SIGNER_SOCKET`; the signer creates its key on first start. A
  production API refuses to start without `SIGNER_SOCKET` unless
  `SIGNER_DANGEROUS_ALLOW_UNSIGNED_JOBS=true`. Pull the new Compose file (or add the
  signer to your own deployment) before the upgrade. On an install that already has
  scopes, run the scope ledger bootstrap described in `docker-compose.job-signer.yml`,
  or set `SIGNER_LEDGER=audit` in `.env` until it is done. The all-in-one image starts
  the signer itself, with its key under `/data/signer`. Back up the `signer-keys` volume
  offline.
- **Remove `WORKER_HEALTH_CHECK_ENABLED` and `WORKER_HEALTH_CHECK_INTERVAL`** from the
  environment as well: the legacy sensor health checker is gone and start-up refuses them.
- **Remove `AI_TRIAGE_ENABLED`** from the environment: start-up refuses it. A provider
  key makes platform AI available, and each organization turns AI triage on itself in
  **Settings > AI > AI settings**; organizations that already used it stay on.
- **All-in-one image.** Each process runs under its own user with only its own
  settings, and the gateway's storage moves from `/data/caddy` to
  `/data/gateway/caddy` on the first start (automatic). In TLS mode `files`, the key
  under `/certs` must be readable by uid 1004.
- **Bundled Compose sensor.** It no longer shares a network with PostgreSQL and Redis.
- **Remediation campaigns hold tasks.** The campaign finding filters and the endpoints
  built on them are removed (`GET /api/v1/remediation/campaigns/{id}/findings`,
  `POST .../{id}/resolve`, `POST .../{id}/refresh`); what a campaign tracked becomes its
  tasks.
- **Helm.** Chart 0.32.0 and later add the job signer. See [Kubernetes](../install/kubernetes.md).

Source: `server/CHANGELOG.md`, section v0.12.0 (Security and Removed entries).

### From v0.10 to v0.11.0

Migrations `002908` to `002915` are all additive; the API can keep running while
they apply. Then check:

- **Managed services need the administrators' audit sink (v0.11 to v0.21 only).** With
  `MANAGED_SERVICE=true` and `APP_ENV=production` these releases refuse to start unless
  `ADMIN_AUDIT_SINK` is set (`https://...` with `ADMIN_AUDIT_SINK_SECRET`,
  `syslog+tls://...`, or `file://...`). Self-managed installations (`MANAGED_SERVICE`
  unset) are not affected. If you upgrade on to v0.22.0 or later, do not set it: those
  releases refuse to start while it is set
  ([From v0.21 to v0.22](#from-v021-to-v022)).
- **Re-run the database role script when the console has its own role.**
  Installations with `DB_ADMIN_USER` re-run `deploy/postgres/least-privilege-roles.sql`
  with `admin_user` after the migrations, so the console role gets the new
  `admin_approvals` table and the API role loses it. The Compose stack does this on
  `up` (the `db-grants` job runs after `migrate`); other deployments run the script
  themselves ([Docker Compose](../install/docker-compose.md),
  [Backup and restore](backup-restore.md)).
- **Console pages moved.** The console has one **Health** page (`/health`) and one
  **Platform scanning** page (`/scanning/platform`); `/operations`, `/system`,
  `/system/platform-scanning` and `/system/shared-sensors` no longer exist and
  have no redirects. The sidebar groups are now Customers, Scanning, Security,
  Settings and Monitoring ([Platform console](../console/index.md)).
- **A second super admin approves the most dangerous console actions.** With two or
  more named super admins, making or removing a super admin, turning off the
  security-key requirement, removing or relaxing the administrators' identity
  provider, opening sign-up, re-signing an audit chain and deleting an organization
  now need another super admin's approval ([Approvals](../console/security.md#approvals)).
- **Settings moved to the console.** CAPTCHA keys, the deployment region, the
  default storage quota, an alert webhook and the platform AI provider are set in
  the console ([Console settings](../console/settings.md)). Nothing to do:
  `CAPTCHA_TURNSTILE_*`, `DEPLOYMENT_REGION` and the AI provider keys still work
  and lock their setting; `STORAGE_TENANT_QUOTA_MB` stays the default until the
  console stores one. `SIGNUP_MODE=open` no longer stops start-up without CAPTCHA
  keys: open sign-up stays closed until a CAPTCHA is configured.
- **Deleting an organization waits 14 days.** An owner's deletion now schedules it
  (`DELETE /api/v1/tenants/{tenant}` answers `202` with `deletion_due_at`) and any
  owner can cancel from the sign-in page; a super admin can still **Delete now**
  ([Delete an organization](../console/organizations-and-users.md#delete-an-organization)).
- **Suspension and account blocking.** Organizations can be suspended and accounts
  blocked from the console; a suspended organization's credentials get
  `403 ORGANIZATION_SUSPENDED`.
- **Console sessions.** At most three console sessions per administrator; a super
  admin's write is refused with `503 AUDIT_UNAVAILABLE` when the admin activity log
  cannot be written; administrator accounts can no longer sign in on the
  organization site. A console tab open during the upgrade may need a reload.
- **API clients.** Dashboard SLA and MTTR fields may be `null` when they cannot be
  measured. `GET /api/v1/admin/platform-users` no longer requires `q`. The program
  feed admin routes (`/api/v1/admin/program-feed`) are removed.
- **Helm and Ansible.** Use the chart and kit release that names v0.11.0
  ([Kubernetes](../install/kubernetes.md), [Ansible](../install/ansible.md)); the
  newest chart is {{ site.data.versions.chart }}.

### From v0.9 to v0.10

Several migrations of v0.10.0 drop columns the previous API reads. **Stop the API
while the migrations run** (Compose: `docker compose stop api web` before
`docker compose up -d`), then start the new release. Before upgrading:

- **Set `FINGERPRINT_KEY`** (required outside development, at least 32
  characters). On an existing installation set it to the current
  `APP_ENCRYPTION_KEY` value, so every stored secret fingerprint stays valid, and
  never rotate it.
- **Replace `TENANT_CREATION_MODE` with `SIGNUP_MODE`** and remove
  `AUTH_ALLOW_REGISTRATION`; the API refuses to start while they are set.
  `admin_only` is `SIGNUP_MODE=disabled` (the default); `self_service` is
  `SIGNUP_MODE=open`, which needs the platform e-mail and, for self-service
  organizations, starting limits (`SELF_SERVICE_START_LIMITS`, or limits saved in
  the console) before start.
- **Remove the retired sensor version variables** `SENSOR_LATEST_VERSION`,
  `SENSOR_MIN_VERSION`, `SENSOR_SDK_LATEST_VERSION` and `SENSOR_SDK_MIN_VERSION`:
  the API refuses to start while one is set. `SENSOR_IMAGE` still points the
  install snippets at a mirror. Edited sensor templates move to the
  `configs/sensor-products` layout (`SENSOR_CONFIG_TEMPLATES_DIR`).
- **Note your legal settings.** `LEGAL_*`, `SECURITY_CONTACT`, `SECURITY_POLICY_URL`,
  `SECURITY_TXT_ENABLED` and `NEXT_PUBLIC_TERMS_URL`/`NEXT_PUBLIC_PRIVACY_URL` are no
  longer read: enter them in the console under **Settings › Legal** after the
  upgrade.
- **Reconfigure the admin audit sink** if it used `ADMIN_AUDIT_SINK_TOKEN`,
  `syslog+tcp://` or `syslog+udp://` (now `https://` with `ADMIN_AUDIT_SINK_SECRET`,
  `syslog+tls://` or `file://`). This applies up to v0.21 only; unset the sink settings
  before v0.22.0 ([From v0.21 to v0.22](#from-v021-to-v022)).

The platform console:

- **It is its own service on its own site.** The Compose stack runs the `console`
  service (`ghcr.io/openctemio/openctem-console`); the gateway serves it at
  `https://<host>:8443` (`OPENCTEM_ADMIN_SITE=port`, the default) or on its own
  host name (`OPENCTEM_ADMIN_SITE=host` with `OPENCTEM_ADMIN_HOST`). There is no
  `/admin` path on the main site. Publish port 8443 (the Compose file does; with
  the all-in-one image add `-p 8443:8443`). Deployments other than this Compose
  file add the console service.
- **Who may reach it.** Only private networks by default: an operator who reaches
  the console from a public address sets `OPENCTEM_ADMIN_ALLOWED_CIDRS` (and the
  API's `ADMIN_ALLOWED_CIDRS` outside Compose) before upgrading, or the console
  answers 403.
- **Administrators sign in again** on the console's site, and press **Elevate**
  before changing anything (`ADMIN_ELEVATION=off` keeps acting as their own role).
  A platform identity provider's redirect URI becomes `<console origin>/login/callback`.
- **Security keys** need `ADMIN_PUBLIC_URL` set to the console's origin
  ([Where the console is](../console/index.md#where-the-console-is)).
- **In production, the console's CSRF key** is derived from `AUTH_JWT_SECRET` (or
  `APP_ENCRYPTION_KEY` when it is derived); with `AUTH_PROVIDER=oidc` set
  `AUTH_JWT_SECRET` explicitly, the same on every replica.

Sensors and scanning:

- **The sensor mTLS listener moved from `:8443` to `:9443`.** Only a deployment
  that publishes or proxies it itself changes its target (or sets
  `SENSOR_MTLS_LISTEN_ADDR=:8443` and `SENSOR_MTLS_UPSTREAM=api:8443`); the Compose
  overlays already use 9443.
- **Update sensors to a release that reports `http.identity@1`** before upgrading,
  and restart sensors that register a manifest afterwards; until then, jobs on
  program targets that require identification wait.
- **Jira inbound webhooks** move to the integration's own URL
  (`/hooks/jira-integrations/{id}`): create the webhook again with the new URL and
  secret.
- **GitHub inbound webhooks** move to the integration's own URL
  (`/hooks/github-integrations/{id}`); `/api/v1/webhooks/incoming/github?tenant=` is
  removed. Change the URL of each GitHub webhook. A secret already generated keeps
  working on the organization's first GitHub integration; generate one for any other
  GitHub integration.
- Behind a Cloudflare Tunnel, set `OPENCTEM_CLIENT_IP_HEADERS=Cf-Connecting-Ip` so the
  gateway passes the real client address.

Data and access changes to plan for:

- **Suppression rules need an end date.** A rule without one expires 90 days after
  the upgrade and its findings reopen then; review the rules flagged **Review** in
  Exceptions before that date.
- **API keys** get 403 on `/audit-logs` (read the audit log with a user session),
  and organization keys without a user are revoked: mint a new key (bound to its
  creator).
- **Remediation keys** of existing findings change on a backfill:
  `refingerprint -remediation-keys` (dry run), then `-apply`. Campaigns that track
  an old key are re-created from the new group. Optional: `repomerge` (dry run)
  and `repomerge -apply` merge duplicate repository assets.
- **API clients:** `GET /api/v1/fleet` is removed (use the sensor and CI pipeline
  lists); system roles (`admin`, `member`, `viewer`) change only through the member
  role route, not `/users/{id}/roles`; the Researcher role has an organization's own
  ID (`GET /api/v1/roles`); `properties.technologies` is now `technologies`.

Upgrades within v0.9 (v0.9.0 to v0.9.6) need no guide of their own. Check
these points when you reach v0.9.5:

- **GitHub App: add Members: Read.** Binding a GitHub App installation now
  checks that the person is an owner of the GitHub organization. Without the
  **Members: Read** organization permission no organization installation can
  be bound ([GitHub App permissions](../scanning/ci-integration.md#github-app-permissions)).
- **GitLab: group or project access tokens only.** A new GitLab connection
  made with a personal access token is refused. Connections made earlier
  keep working until removed; reconnect them with a group access token.
- **Break-glass overrides need the full commit id.** Overrides saved with an
  abbreviated id stop applying; create them again.
- **Sensors.** Sensor v0.21 runs the daemon with platform commands by default
  and detects its tools; `-tools`, `SENSOR_TOOLS`, `-daemon` and
  `-enable-commands` are deprecated. See
  [Upgrade, back up and remove](../sensors/operate.md).

Check these points when you reach v0.9.6:

- **CI runners v0.3.0 and later only.** A pipeline on openctemio/ci v0.2.0 or
  older is refused with `403 RUNNER_OUTDATED`, which names the line to change.
  Update every pipeline to the v0.3.0 pin before you upgrade
  ([CI/CD integration](../scanning/ci-integration.md)).
- **CI trust audiences name the organization.** A migration moves GitHub and
  GitLab trust configurations to the audience `openctem:tenant:<id>`. For 90
  days a pipeline that existed before the upgrade may still request its old
  audience, until it requests the new one once; after that it is refused with
  `legacy_audience`. The trust card shows the old audience and its end date.
- **Creating or changing CI trust, and the CI settings, need a recent
  sign-in** (step-up), like a break-glass.
- **The gate fails a run that skips an expected scan** (`missing_capability`)
  when the repository has a coverage expectation.
- **Inline ignore comments and ignore files no longer hide findings** with
  runner v0.3.0. From a verified default-branch run each becomes a pending
  suppression request for the security team.
- **Accepting or dismissing a high or critical exposure takes two people.** The
  first call stores a pending request; a second approver applies it.
- **Approving a suppression rule closes the open findings it matches**, up to
  10,000 per approval.
- **SAST findings are keyed on the code they flag**, not on the engine. Existing
  findings move to the new key on their next sighting and keep their triage.
- **Platform scans run static analysis with opengrep.** A platform job whose
  tool is semgrep is refused when it is created; platform-operated sensors
  never fetch registry rules.
- **OIDC signing keys stop verifying after 6 hours** without a refresh (was 24
  hours). A longer outage of a sign-in or CI token issuer stops sign-ins or CI
  exchanges through it until it is reachable again.

Read [what changed](#every-change-of-a-release) in
every version between yours and the target. How versions are numbered:
[Versioning and releases](versioning.md).

## Security advisories: database patch releases

PostgreSQL publishes security fixes as minor releases of the same major version.
Apply them when they appear, independently of OpenCTEM releases: install the new
minor release and restart the database. A minor release needs no dump, restore or
data migration, and OpenCTEM needs no change. Rebuild any third-party C extensions
you added to the database server (OpenCTEM itself uses only the contrib extensions
that ship with PostgreSQL).

| Date | Release | Why |
|---|---|---|
| 2026-11-12 | PostgreSQL 17.12 | Upstream security release; fixes CVE-2026-6460 (authenticated arbitrary code execution, CVSS 8.8) among others. |

- **Docker Compose** (`postgres:17` by default): `docker compose pull postgres` then
  `docker compose up -d postgres`. The API reconnects by itself after the restart. If you
  set `POSTGRES_VERSION` to a minor release in `.env`, set it to `17.12` (keep the
  `-alpine` suffix if your data directory was created by the Alpine image).
- **Ansible kit**: the kit pins `postgres:17.12` by digest in `versions.yml`; update the
  kit and re-run the deploy playbook with your current `openctem_version`. Only the
  database container is recreated. Air-gapped installs mirror the new digest first
  ([air-gapped install](../install/air-gapped.md)).
- **Kubernetes and the all-in-one image**: the database is yours (managed service or
  your own server); upgrade it to 17.12 the way that service does. The Helm chart's
  backup job pins 17.12 from chart 0.42.1.

Check the running version with `SELECT version();`.

## How upgrades work

- **One version for the platform.** The API, the web console, the migrations
  image and the all-in-one image share the release tag. Always run them at the
  same version.
- **Migrations run before the API.** The Compose `migrate` service, the Helm
  migration Job and the all-in-one start-up apply them first. The API never
  migrates the schema itself: on start it checks the schema and refuses to start
  when a migration it ships is not applied, when the database is dirty (a
  migration failed midway), or when it is older than the migration baseline.
- **Migrations are backward compatible by design** (expand, then contract in a
  later release), so the previous release keeps working against the new schema.
  Exceptions are called out in the release's upgrade guide.
- **Sensors and the SDK are released separately.** The platform judges each
  sensor against the compatibility ranges in its `versions.yaml` and learns newer
  sensor and SDK releases from the signed release feed, without a platform release
  ([Versioning](versioning.md)). Upgrade the platform first unless the release
  guide says otherwise.

The reasoning, the CI guard on destructive migrations and dirty-migration
recovery are in
[safe-deploy-and-migrations.md](https://github.com/openctemio/openctem/blob/develop/server/docs/deployment/safe-deploy-and-migrations.md).

## Before every upgrade

1. **Back up** the database, the secrets and the volumes
   ([Backup and restore](backup-restore.md)), and check the dump is readable.
   With Docker Compose: `./backup.sh && ./backup.sh verify` in `{{ site.data.versions.backend_dir }}/deploy`.
2. **Check the migration state.** `dirty` must be `f` (from v0.16.0 `version` is a fence
   number; the applied migrations are listed in `schema_migrations_applied`):

   ```bash
   docker compose exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT version, dirty FROM schema_migrations"'
   ```

3. **Read the release notes** for new required settings and removed ones. After an upgrade
   that tightens the console's CSRF checks, a browser tab opened before the upgrade gets one
   `403` on its first write; reloading the page fixes it.
4. **Verify the images** of the new release with the `cosign` commands in its
   release notes ([Verify a release](versioning.md#verify-a-release)). In a controlled or
   air-gapped environment, follow
   [the upgrade procedure there](../install/air-gapped.md#6-upgrades-in-a-controlled-environment).
5. **Rehearse** large upgrades on a copy of production.

## Docker Compose

**An install from the bundle** (the one-command install): unpack the new release's bundle in a new
directory and run there

```bash
./install.sh --upgrade-from /path/to/current/install
```

It moves your settings, checks the image signatures, starts the new release and waits until it is
healthy. Every step: [Upgrading to a new release](../install/docker-compose.md#upgrading-to-a-new-release).

**An install from a git checkout**: check out the new release tag and run `./install.sh --upgrade` in
`{{ site.data.versions.backend_dir }}/deploy`. It does the same in place.

**By hand**, when you do not use the installer (for example with images from your own registry, which
the installer's signature check refuses), in `{{ site.data.versions.backend_dir }}/deploy` of a git checkout:

```bash
NEW_VERSION={{ site.data.versions.platform }}   # the release you upgrade to
git fetch --tags
git checkout "$NEW_VERSION"
diff <(grep -o '^[A-Z_]*=' .env | sort) <(grep -o '^[A-Z_]*=' .env.example | sort)
grep -q '^OPENCTEM_VERSION=' .env || echo "OPENCTEM_VERSION=" >> .env
sed -i "s|^OPENCTEM_VERSION=.*|OPENCTEM_VERSION=$NEW_VERSION|" .env
docker compose pull
docker compose run --rm --no-deps api -check-config
docker compose up -d
docker compose ps
```

The `diff` lists settings the new `.env.example` adds (and ones you set
yourself). Add any new required setting before `up`; `-check-config` reports the
first setting the new release refuses, without starting anything. On `up`, the
one-shot `migrate` service applies the database migrations and must exit with
code 0 before the API starts (the API refuses to start on an older schema); then
check `https://<host>/health` and sign in.

`OPENCTEM_VERSION` sets the tag of every platform image in the stack. Leave the
per-image `API_VERSION` and `UI_VERSION` overrides unset.

If you use overlays, list them in `COMPOSE_FILE` in `.env`, or pass the same `-f` files to every command.

## All-in-one image

Pull the new tag and recreate the container with the same volume and env file
(see [All-in-one image](../install/all-in-one.md#upgrading)). Migrations run on
start; with several replicas, only one migrates at a time.

## Kubernetes (Helm)

```bash
helm repo update
helm upgrade openctem openctem/openctem -n openctem -f values.yaml --version <chart-version>
```

Use the chart version whose `appVersion` is the release you want
(`helm search repo openctem/openctem --versions`). The migration Job runs before
the new pods. Read the "Upgrading to" sections of the
[chart README](https://github.com/openctemio/helm-charts/blob/main/charts/openctem/README.md)
for every chart version you cross.

## Rollback

- **Roll the application back, leave the schema forward.** Start the previous
  release without its migration step (Docker Compose and the all-in-one image
  below, or `helm rollback`). The previous release passes its schema check against
  the newer schema, because the check only refuses a schema that is behind.
- **Do not run the previous release's migration job.** An older migrations image
  refuses a database a newer release migrated ("a newer release migrated it;
  nothing was changed") and exits with an error; that is expected.
- **Do not run down migrations** to undo a release. Some data migrations cannot
  be reversed; the way back from those is the pre-upgrade backup.
- `helm rollback` reverts Kubernetes objects only, never the database.

**Docker Compose.** A plain `docker compose up -d` at the previous version runs the
one-shot `migrate` service first, and the API waits for it to succeed, so the API
does not start. Start the application services without their dependencies instead.
From the bundle, work in the previous release's directory, without the `git checkout` line. An upgrade
with `--upgrade-from` moved the settings out of it: first copy `.env`, and `certs/` and `backup-secrets/`
if you have them, back from the new directory. From a git checkout, in
`{{ site.data.versions.backend_dir }}/deploy`:

```bash
PREV_VERSION=vX.Y.Z   # the release you go back to
git checkout "$PREV_VERSION"
sed -i "s|^OPENCTEM_VERSION=.*|OPENCTEM_VERSION=$PREV_VERSION|" .env
docker compose pull signer api web console gateway
docker compose up -d --no-deps signer api web console gateway
docker compose ps
```

While the previous release runs on the newer schema, start or recreate services with
`--no-deps` (or use `docker compose restart`). When you move forward again, the normal
[upgrade commands](#docker-compose) apply. The
[Ansible installer kit](../install/ansible.md) does the same with
`playbooks/71-rollback.yml`.

**All-in-one image.** Start the previous tag with `MIGRATE_ON_START=false`; otherwise
its start-up migration refuses the newer database and the container exits.

If the previous release misbehaves on the migrated database, restore the pre-upgrade
backup at the previous version (`./backup.sh restore <dir> --yes`, see
[Backup and restore](backup-restore.md#restore-docker-compose)). Data written since the
upgrade is lost.

## After the upgrade

- Check the API log for warnings at start-up (see [Log reference](logs.md)).
- On Docker Compose, make a new [recovery kit](backup-restore.md#recovery-kit) when the
  release guide asks for it or a key changed, and run its drill
  (`./openctem recovery-kit verify <kit>`).
- Update sensors when the console or the Sensors page reports them outdated or
  unsupported, or when the release guide asks for it: [Sensors](../sensors/index.md).
- With `DB_ADMIN_USER`, check the API's start-up log: it logs an error when the API
  role can still write the console's tables (the role script was not re-run).
- Update API clients and CI pipelines for any removed or renamed routes listed
  in the release notes.

---
title: Getting started and the dashboard
parent: User guide
nav_order: 1
---

# Getting started and the dashboard

This chapter covers signing in, choosing an organization, accepting an
invitation, finding your way around the console, the dashboard, notifications
and your own account settings.

OpenCTEM is a multi-tenant **Continuous Threat Exposure Management (CTEM)**
platform: each organization's data is fully separated from every other
organization's. The console is organized around the five CTEM stages:

1. **Scoping**: define the attack surface and its business context.
2. **Discovery**: find assets, vulnerabilities and other exposures.
3. **Prioritization**: rank risk by exploitability and business impact.
4. **Validation**: verify that threats are real and that controls work.
5. **Mobilization**: carry out remediation and track progress.

## Sign in

Open the console and go to **Sign in** (`/login`).

![The sign-in page with email and password fields]({{ site.baseurl }}/assets/images/install/sign-in.png)
*Figure: The sign-in page.*

1. Enter your **Email** and **Password** and click **Sign in**. The
   **Forgot password?** link sits next to the password label.
2. Below the form, under **Or continue with**, you may see icon buttons for
   **Google**, **GitHub** and **Microsoft**. Each appears only when the platform
   operator has configured that provider; if none is configured, the block is
   hidden. If you already have a password account with the same email, see
   [Google sign-in for an existing account](#google-sign-in-for-an-existing-account).
3. If your organization uses single sign-on, type your work email: when its
   domain signs in through an organization's SSO, an **Organization SSO**
   section with a **Sign in with {provider}** button appears. A sign-in link
   that ends in `?org=<your-organization>` shows the same section. SSO for an
   organization is set up by the platform administrator (see
   [Identity and access](../identity/index.md)).
4. After repeated failed sign-ins from your network the page asks for a
   **Security check** before you try again.

### Two-factor authentication at sign-in

If you have turned on two-factor authentication, a second step asks for the
**Authentication code** (six digits from your authenticator app); click
**Verify**. If you do not have your phone, choose **Use a backup code instead**
and enter one of your backup codes (each code works once; v0.35.x calls them
recovery codes).

If your organization **requires** two-factor authentication and you have not set
it up yet, the second step is **Set up two-factor authentication**: scan the QR
code with an authenticator app (or type the secret key), enter the code, click
**Turn on and continue**, then save the backup codes it shows (**Copy** or
**Download**), tick **I have saved my backup codes** and click **Continue**.

### Google sign-in for an existing account

If you registered with a password and then click **Google** (or GitHub or
Microsoft) with the same address, the sign-in page says **You already have an
account**: Google is never linked to your account without your say-so. Sign in
with your password (**Forgot your password? Reset it** if needed) and your
second factor. The app then asks **Link Google to your account?**: enter the code
from your authenticator app (or your password, if you do not use two-factor
authentication) and click **Link**. Your other sessions are signed out and you
get an email about it. From then on Google signs you in; if you use two-factor
authentication, the second step still asks for your code. You can also link it
later from **Account > Security > Connected sign-in methods**.

### Where you land after signing in

| You are | You land on |
|---|---|
| A platform administrator | Nowhere in this app: the page says to sign in on the platform console, a separate site with its own sign-in (see [Platform administration](11-platform-administration.md)) |
| A member of one organization | That organization's dashboard (or the page you were sent to) |
| A member of several organizations | **Select an organization**, where you pick one |
| A member of no organization | The onboarding page (see below) |

### Organization suspended or scheduled for deletion

- **Suspended**: when the platform operator suspends an organization, signing in
  to it, and every API key, AI assistant token, sensor and integration of it,
  is refused with "This organization is suspended. Contact support." Nothing
  is deleted; everything works again once the suspension is lifted.
- **Scheduled for deletion**: after an owner deletes the organization it stays
  closed to everyone for 14 days, then it is deleted. When an owner signs in
  during those days, **Organization scheduled for deletion** shows the date and
  offers **Cancel deletion**, which reopens the organization as it was (sign in
  again to open it), or **Continue without it**. Other members cannot open the
  organization until an owner cancels.

If your own account is blocked by the platform operator, sign-in is refused and
your sessions, API keys and AI assistant tokens stop working.

### Forgot your password

Click **Forgot password?**, enter your email and click **Send reset link**. If an
account exists for that email, you receive a link to **Reset password**: enter a
**New password**, confirm it and click **Reset password**. The link expires after
a limited time (one hour by default); if it has expired, use **Request a new reset
link**.

### Accounts created by an administrator

An owner or administrator can create your account directly instead of inviting
you. You then receive a one-time setup link that opens **Set your password**.
Choose a password, confirm it and click **Set password**, then sign in. Setup
links work once and expire; if yours no longer works, ask your administrator for
a new one.

![The Set your password page with the password and confirmation fields]({{ site.baseurl }}/assets/images/install/set-password.png)
*Figure: Choosing a password from the one-time link.*

## Create an account

By default, accounts are created by administrators and through invitations,
SSO or SCIM; public sign-up is off. The platform operator sets the ceiling
(`SIGNUP_MODE`: `disabled`, `domain` or `open`, see
[Sign-up and invitations](../identity/sign-up-and-invitations.md)) and the
platform console's sign-up policy stays at or below it. The **Sign up** link on
the sign-in page appears only when the policy allows public sign-up, or when you
arrive from an invitation link. When registration is off, `/register` shows
**Registration is disabled**.

When registration is available:

1. Click **Sign up** (or open the link from your invitation).
2. Fill in **First name**, **Last name**, **Email**, **Password** and
   **Confirm password** (and the **Security check**, when the platform shows
   one), and click **Create account**. The password must meet the platform's
   password policy (at least 12 characters by default).
3. Under public sign-up every address is verified: confirm it from the email
   you receive, then sign in. (An invited account follows the organization's
   email verification setting.)

If you came from an invitation, the email is pre-filled and the invitation is
carried through registration. If the sign-up policy refuses the address, you see
**Your organization isn't set up yet**, which says nothing about whether the
address has an account; with **Request access** on, that page also offers a
request form that an administrator reviews. If your address belongs to an
organization that requires single sign-on, you are sent to the sign-in page to
continue with your organization's SSO.

## Choose or create an organization

An **organization** is your isolated workspace,
with its own assets, findings, members and settings.

- **Several organizations:** you land on **Select an organization**. Click the
  organization to work in. A search box appears when you belong to more than six.
  From v0.32.0 the organization opened last in this browser is listed first,
  marked "opened last" and focused, so Enter opens it (only its id is kept, in
  the browser). An organization a platform administrator suspended is listed
  last, marked **Suspended**, and cannot be chosen; the organization switcher
  shows the same list.
  **Sign out and use a different account** is at the bottom.
- **No organization:** the onboarding page offers what applies to you, after
  your email address is verified:
  - **Invitations** waiting for your address, each with **Accept**.
  - **Your company on {product}**: an organization that verified your email domain
    and lets colleagues join, with **Join** (at once) or **Ask to join** (an
    administrator approves; **Waiting for approval** until then, and you get an
    email when they decide).
  - **Or start fresh**, when the installation lets you create an organization:
    **Set up your first organization** with an **Organization name** (the
    **Organization URL** is filled in for you; it may contain lowercase letters,
    numbers and hyphens), an optional **Description** and optionally **Products**
    (leave it empty to get every module), then **Create organization**. The data region is shown and fixed once
    the organization exists. From v0.32.0 the starting set you pick is applied to
    the new organization (before, it got every module), and when the organization
    requires two-step verification from its owner you set it up in place and the
    organization opens, instead of being signed out.
  - On installations where only the platform administrator creates
    organizations (the default) and nothing else applies, you see **You are not a
    member of any organization yet**: ask your administrator to add you, or open
    the invitation link you received.

When you may create another organization, **Create a new organization** is also offered
on **Select an organization** and **Create organization** in the organization switcher.

To leave an organization yourself, use **Leave organization** on
**Organization settings > You > Membership**: every member can,
whatever their role. The only owner cannot leave and the button says why;
transfer ownership first (see
[Team and access](02-team-and-access.md#transfer-ownership)).

## Accept an invitation

An invitation link opens **Invitation**: "{name} invited you to join
{organization}". It shows the organization, who invited you, the invited email
("For ...") and, when three days or fewer remain, when it expires.
**What you get** lists your **Role** (or **Roles**) and the **Teams** you join
(with no team you see data only once a team includes you, unless your role sees
all of the organization's data). It also says when the invitation changes how you
sign in: if you join from outside the organization, members see an **External**
badge next to your name and your access may end on a date; if the organization,
or your roles, require two-factor authentication, you set it up before you can
open the organization. Invitations last seven days by default.

- **Not signed in:** click **Sign in to accept**, or **Create your account** if
  you are new.
- **Signed in:** click **Accept invitation** to join, or **Decline** (it asks for
  confirmation). If you were invited under a different email, choose **Sign in
  with a different account**.

If the invitation has expired or was already used, the page says so; ask the
person who invited you for a new one.

### Ownership invitation

A platform administrator can create an organization for you and leave its
owner seat empty. You then get an e-mail, and **Organizations waiting for you**
lists it in your account. Choose **Accept and become owner** (you confirm your
identity again, and your e-mail address must be verified) or **Decline**.
Nobody becomes an owner without accepting. The invitation lasts seven days.

## Find your way around

### The sidebar

- The top group holds **Dashboard**, **My work**, **Findings**,
  **Vulnerabilities**, **Approvals** (the false-positive and accepted-risk
  requests waiting for decisions), **Ready to close** and **Campaigns** (test
  and fix campaigns).
- Below it are the CTEM stage groups (**Scoping**, **Discovery**,
  **Prioritization**, **Validation**, **Mobilization**) and **Insights**.
- The footer holds **Organization settings** and **Help** (**Documentation**, **Keyboard
  shortcuts**, **Report a bug**, **Send feedback or request a feature**,
  **Report a security vulnerability** and **About**; a vulnerability report
  never opens a public issue). **About** shows the release and, under
  **Open-source licenses**, the open-source components of the build with their
  licenses. Error pages offer **Report this problem** and **Copy diagnostics**
  (version, browser, error code and request ID; no organization names, e-mail
  addresses or data).
- A **Pinned** section at the top holds the pages, built-in findings views and saved
  views you pinned (up to 12 per organization), each view with its live count; see
  [Exposures and findings](05-exposures-and-findings.md#views).
- Some pages have sub-pages shown as tabs at the top of the page (for example
  **Assets**: Inventory, Needs attention, Groups, Activity).

### The organization switcher

The card at the top of the sidebar shows the current organization. Open it to see
your role, the member count and the **Organization ID** (with a copy
button), and to **Switch organization**.

### The header

The header starts with where you are (the page and the pages above it, each a
link). Then, from left to right:

- **Search or run a command** (or <kbd>⌘</kbd>/<kbd>Ctrl</kbd>+<kbd>K</kbd>)
  opens the command palette: every page and settings page, the theme, and help.
- **Create** (+): **New scan**, **Add asset**, **New finding**, **Import
  results**, **Remediation task** and **Invite people**, as your permissions
  allow.
- **Full screen** toggle.
- **Pending approvals**, with the number of requests waiting for you.
- The **notification bell** with your unread count. The panel has **Mark all as
  read** and **View all notifications**.
- The **theme** switch: Light, Dark or System.
- Your **avatar menu**: **Account settings** (your profile, security,
  preferences and organizations), **Organization settings**, **Language**
  (English or Vietnamese), **Theme** and **Sign out**. On a phone the menu opens
  as a sheet from the bottom of the screen.

![The CTEM dashboard in the dark theme]({{ site.baseurl }}/assets/images/overview/dashboard-dark.png)
*Figure: The dark theme, chosen with the theme switch in the header.*

### Permissions in the console

Many buttons are hidden or disabled depending on your permissions. A disabled
control usually explains why on hover. If you cannot find a button described in
this guide, you most likely do not have the permission, or the module is off.

### Keyboard shortcuts

| Keys | Action |
|---|---|
| <kbd>⌘</kbd>/<kbd>Ctrl</kbd>+<kbd>K</kbd> | Search pages and settings |
| <kbd>⌘</kbd>/<kbd>Ctrl</kbd>+<kbd>B</kbd> | Show or hide the sidebar |
| <kbd>⌘</kbd>/<kbd>Ctrl</kbd>+<kbd>J</kbd> | Open or close [Ask](ask.md) (from v0.37.0) |
| <kbd>⌘</kbd>/<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>1</kbd>…<kbd>9</kbd> | Switch to organization 1 to 9 |
| <kbd>⌘</kbd>/<kbd>Ctrl</kbd>+<kbd>Enter</kbd> | In a finding drawer: open the full finding page |
| <kbd>⌘</kbd>/<kbd>Ctrl</kbd>+<kbd>C</kbd> | In a finding drawer: add a comment (when no text is selected) |
| <kbd>C</kbd> | On a finding: open the activity and write a comment |
| <kbd>T</kbd> | On the findings list: open [triage mode](05-exposures-and-findings.md#triage-mode) |
| <kbd>J</kbd> and <kbd>K</kbd> | On a finding opened from a list: the next and the previous finding of that list |
| <kbd>Esc</kbd> | In lists: clear the selected rows |
| <kbd>/</kbd> | In lists: put the cursor in the list's search box |
| <kbd>F</kbd> | In lists: open the filters (on findings and assets: **Add filter**) |

### List toolbars

Every list follows the same pattern:

- **A title row** names what the list shows (the list, or the saved view you
  chose) with one count (on **Findings**, click the title to change the view), then **Refresh** and, where the list has them,
  **Export** and other list actions; on a phone the extra actions are under one
  **More** menu.
- **The toolbar.** On **Findings**, **Assets** and **Scans** a **Basic** |
  **Query** switch comes first: **Basic** is a plain search, **Query** takes the
  [query language](05-exposures-and-findings.md#search-filter-group-and-save-views). Then the search
  box, which names what it searches (for example "Search name, host, IP, version
  or tool…"); the × in the box or <kbd>Esc</kbd> clears it. **Add filter** opens
  the list's filters in one panel (a sheet on a phone), and each filter you set
  shows as a chip under the toolbar. The **Filters** button shows how many
  filters apply. **Display** (at the far end) sets the row density and the
  columns.
- **Rows** stay short: the name keeps to one line and other values wrap to at
  most two (hover for the full text). A click on a row opens its quick view over the
  list (on findings, with **previous** and **next** to move through the rows);
  the name is a real link, so <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+click opens the full
  page in a new tab. The row menu (**⋯**) has the same actions on a desktop and a
  phone; an action that does not apply stays in place, disabled, with the
  reason.
- **Selection.** Ticking rows opens a bar of bulk actions at the bottom. On a
  phone, choose **Select** in the toolbar's **More** menu first.
- **On a phone** a list shows cards instead of a table, and **Show 25 more**
  under the last card instead of page numbers.
- **Empty and error states** say why the list is empty (nothing yet, nothing
  matches the filters, no permission, or the list could not be loaded) and offer
  one next step, such as **Clear filters** or **Retry**.

## The dashboard

**Dashboard** (`/`) shows one of your stored dashboards: how exposed you are,
whether it is getting better, and what to fix next. Every widget is drawn from
the dashboard's stored figures, and each one has its own error state, so one
widget that fails never blanks the page.

![The CTEM dashboard: the key figures, the five stages of the CTEM loop with their state, what to fix next, and new against fixed findings]({{ site.baseurl }}/assets/images/overview/dashboard.png)
*Figure: The CTEM dashboard.*

### Which dashboard opens

- The dashboard you chose last time (remembered in your browser while it still
  exists and you can still open it).
- Otherwise your own default, then the organization's default dashboard (when
  you may view organization dashboards), then the first organization
  dashboard, then your first own dashboard.
- On your very first visit, when there is no dashboard for you at all, you get
  a personal copy of the **CTEM** template, computed for your own access.
  A line under the header offers **Customize** and **Choose another**.
- If your dashboard is an earlier copy of a template, a one-time line names the widgets the template has gained (for
  example the exposure flow) and offers **Add them to this dashboard** (each
  is placed where the template has it), **Switch to the new layout** (a fresh
  copy in the template's current order and sizes; your dashboard stays) or
  dismiss. Your dashboard never changes until you choose.
- Every dashboard that existed before the exposure flow was introduced is
  offered the flow panel once, at the top of its layout, the first time
  someone who may edit it opens it. A toast, **Exposure flow added at the top**,
  has **Undo**; a panel you remove is never added again. Empty dashboards and
  dashboards that already show the flow are left alone, and new dashboards are
  never changed. Adding and undoing are audited.

### What would cut exposure most

**What would cut exposure most** (in the CTEM template, and in the widget
gallery) lists up to three actions and what each would do. Each action
shows its exact effect on a measured figure ("From 14 to 9") and opens the list it
counts. Actions are ranked by the risk points they clear (P0 8, P1 4, P2 2, P3 1)
and are counted in your scope:

- **Known exploited**: fix the open findings in the CISA KEV catalog; P0-P1 open
  falls from a number to a smaller one.
- **Past SLA**: fix the P0-P1 findings past their SLA; **Within SLA** rises.
- **One fix**: apply the proposed remediation that closes the most risk.
- **Blind spot**: cover the tracked assets with no successful scan in the coverage
  window (offered only while discovery coverage is under 90 %, and in the last
  slot).

Each effect is computed for that action on its own. When none of these applies the
widget says "Nothing stands out".

### Key figures and this week in brief

**Key figures** puts five figures in one strip, each counted exactly as its own
widget: **P0–P1 open**, **Known exploited**, **Within SLA**, **Time to fix,
median** and **Discovery coverage**. A figure that cannot be measured says **Not
measured**, never 0. From v0.38.3 the card leads with the open P0 and P1 findings and their split; the findings past
their SLA come next, as a count shown in red only while something is overdue.

**This week in brief** is up to three sentences built from the dashboard's
snapshot of the last 7 days, with fixed wording and no AI: new against fixed
findings (open exposure fell, held or grew), the biggest lever, and the P0–P2
findings due soon or past their SLA. Each figure in a sentence is a link to its
list.

All three widgets are computed into the dashboard snapshot on its refresh
schedule (and by **Refresh now**), in the scope of the person reading.

### The exposure flow

The **Exposure flow** widget (in the widget gallery) follows findings from
where they come from to where they go, for the period of the widget (30 days
by default).

- **Sources** (left): a ranked bar list, the busiest first. Rank by
  **Findings** or by **Assets** (discovery tools that send assets no longer
  show 0), and group by **Tool** or by **Source instance** (a sensor, a CI
  project, a connector or the platform; your choice is remembered in this
  browser). Every source is listed by default; sources with nothing in the
  period (for example dnsx or httpx before their counts arrive) come after the
  others, and **Hide N with nothing** folds them. A source whose last import or
  run failed says **Failed** and one that has gone quiet for more than twice
  its usual interval says **Stale** with its last receipt ("Stale, last receipt
  6 days ago"); both stay in view.
  When a refresh changes the order, rows slide to their new place (not with
  reduced motion) and say how many places they moved. A source's tooltip
  shows received, new or reopened, seen again and not stored, the instances
  that fed it, and a link to the sensor; each count opens that source's
  receipts.
- **Received, new or reopened, actionable** (top of the centre): what came in,
  what became new work, and the open findings with a priority class now.
- **The rings** (v0.18.0 and later): three concentric rings read from the
  outside in: findings received by source, new or reopened by source, and
  actionable findings by priority class (P0 to P3), with the actionable total in
  the middle. Each segment is a link with its name, count and share of its ring;
  a source keeps one colour on its row, its arcs and its curve, and a curve is
  as wide as its volume. Every ring has a muted track, so an empty ring still
  reads as one.
- **The five stages** under the ring: the same stages as the CTEM loop (below),
  each with its state and its figure; the stage to act on is filled.
- **Outcomes** (right): open findings with their severity split, those past
  their SLA, in progress, and those fixed, accepted or closed as false
  positive in the period. Under them: how many findings imports still
  detected and how many approved rules removed.

From a card about 900 pixels wide (a full-width card in a 1280-pixel window)
the flow fills the card in three columns: the sources in a thin frame at the
left edge, the outcomes at the right edge, and the rings with their curves in
between, redrawn on every resize.

Point at a figure, move to it with the keyboard, or tap it once on a phone to
light its path and open a short explanation with a link to its list; tap again
(or click) to open the list. **Esc** closes the explanation. **Show table**
gives every figure as a table.

On a phone the flow puts the answer first: **Actionable now** with its
priority split as one bar, the outcomes as a grid (**Past SLA**, **In
progress**, **Open**, then the closures of the period), the five stages as a
list, and the sources last. Every figure is a tap target of at least 44 px.

The funnel starts at **Findings received**. Every figure is defined once, and equals the list it opens. **New or reopened**
is the receipt list's **New** plus **Reopened** everywhere on the dashboard (the
flow, the noise reduction headline, the funnel and the explanations), with the
suppressed findings shown as part of it. The funnel keeps **Received** and **New
or reopened** as the period's flow, and shows **Actionable now** (open P0 to P3)
apart from it, as a stock.

Source counts come from the import and run receipts, which cover the whole
organization: they show on organization dashboards and for the organization
owner. On a personal dashboard of anyone else, the flow shows the findings
figures for the assets you can see and says that source volumes are
organization figures.

### Intake and noise reduction

The **Intake and noise reduction** widget (in the widget gallery) shows what
each source sent and what OpenCTEM did with it:

- every source with its receipts and health, wired into a summary (new, still
  detected, reopened, resolved by the source); pointing at a source shows its
  own summary. Each figure stays beside its source's name at every width. A
  source also shows the assets its reports created or updated, its kind
  (discovery, detection or platform) and its senders (sensors, CI repositories,
  connectors, uploads, the platform) with their figures and health; a source is
  as unhealthy as its worst sender, and only your organization's own sensors are
  named and linked;
- **Noise reduction**: what was received, split into **new or reopened**,
  **merged** into findings that already exist, **suppressed by rules**
  (approved suppression rules) and **not stored** (out of scope, excluded,
  invalid or failed); the parts add up to what was received;
- the findings closed as false positive in the period;
- the same figures per source as a table.

From v0.18.0 a scan run or CI run that carries the reports of several tools
books each tool's findings on that tool's own row, instead of on the first tool
that reported (a discovery tool used to show the findings of the scanners after
it); receipts written before the upgrade keep their counts on their first tool.
Findings the platform's own version matcher stores show as their own source
(the platform, tool `version-match`).

Every intake figure opens **Findings › Imports** (`/findings/imports`): what
each upload and run did to the organization's findings, with one row per receipt
(**Source**, **Started**, **Status**, **Received**, **New**, **Still detected**,
**Reopened**, **Resolved**, **Suppressed**, **Not stored**), filtered by source,
tool and period, with the totals of the filter. The same list is available through
`GET /api/v1/findings/imports` (see [Ingest](../api/ingest.md)).

### The CTEM loop

**The CTEM loop** widget (second in the CTEM template; the exposure flow
carries the same stages) shows the five stages of the program for the assets you can see, in
order. Each figure opens the list it counts.

| Stage | Figure | Second figure |
|---|---|---|
| **Scoping** | Crown jewels designated | How many have an open P0 or P1 finding |
| **Discovery** | Share of the assets the coverage ledger tracks that had a successful scan in the last 30 days | Assets not scanned in 30 days |
| **Prioritize** | Open P0 findings | Open findings in the KEV catalog |
| **Validate** | Share of open findings with validation evidence | Retests run in the last 30 days |
| **Mobilize** | Share of open findings with an SLA that are within it | Findings past their SLA |

Each stage says whether it is **On track**, **Needs attention**, **Off track**
or **Not measured** (with the reason, for example "No scannable assets in your
scope"; never a 0). **Prioritize** needs
attention while a P0 finding or a finding in the KEV catalog is open. The stage
with the largest gap is marked **Act here**.

**Attack paths to crown jewels** counts your crown jewels that a public entry
point reaches through known relationships, and lists the top ones with how many
entry points reach them. It shows only crown jewels you can see; entry points
and the assets in between are not named. With no crown jewel designated, it
links to **Crown jewels** to designate them.

### The header

- **The dashboard switcher** is the arrow right after the dashboard's name. It
  lists **Organization** dashboards (only when your
  role holds `dashboards:org:view` or `dashboards:org:manage`) and **Mine**,
  with a search box once there are more than eight, plus **New dashboard** and
  **Manage dashboards**.
- **Customize** edits the dashboard in place: your own dashboards, and
  organization dashboards when you hold `dashboards:org:manage`.
- The **⋯** menu has **Duplicate to mine** (an organization dashboard copied
  to your own dashboards), **Set as my default** or **Set as organization
  default** (managers), **Edit details** (your own dashboards, and organization
  dashboards for managers) and **Delete** (your own dashboards).

### Scope and freshness

Under the header a badge says whose figures these are: **Organization-wide**
(the whole organization, for everyone allowed to view the dashboard) or **Your
scope** (computed for the assets you can see). Lists you open from a widget
always follow your own access.

Next to it the freshness line shows when the figures were computed and when the
next scheduled refresh runs, marks figures that are stale or kept after a
failed refresh, and has **Refresh now**. The owner of a personal dashboard, and
managers of an organization dashboard, also see the **Refresh schedule**
(organization default, every 5 or 15 minutes, hourly, every 6 hours, daily or
only on request).

### Reading a widget

- Each widget has a title and one menu: **Open list** (the list the figure
  counts, with the same filter), **Show table** or **Show chart**, and **How
  this is counted** (the definition). It also shows when its figures were
  computed, and, where it makes sense, the change against the
  previous period (green when it is better, red when it is worse, whichever
  direction that is) and a target.
- Clicking a figure, a bar or a row opens the findings list with the same
  filter, so the list matches the number.
- A figure that cannot be measured shows "—" with the reason (for example
  "Too few findings were fixed in this period to measure"), never 0. While the
  organization's dashboard data is built for the first time, widgets say so.

### Templates

**Dashboards** (`/dashboards`) lists your dashboards and ten templates:

| Template | What it shows, in order |
|---|---|
| **CTEM** | Key figures; the CTEM loop; Fix next beside new versus fixed per week; what would cut exposure most; attack paths to crown jewels beside open exposure by priority; new on the attack surface beside certificate expiry |
| **Executive** | Key figures; open exposure by priority over 12 months; this week in brief; attack paths to crown jewels beside new versus fixed per month; time to fix by priority beside accepted risks ending; new on the attack surface in 30 days beside remediation campaign progress |
| **Attack surface** | Discovery coverage, crown jewels exposed, KEV on your assets and priority exposure; attack surface posture beside attack paths to crown jewels; Fix next; new on the attack surface beside certificate expiry |
| **Security program** | Open within SLA, priority exposure, KEV on your assets and time to fix; SLA at risk; new versus fixed beside open findings by age; time to fix by priority beside accepted risks ending |
| **Triage** | Priority exposure, KEV on your assets, open findings and open within SLA; Fix next; new findings per day beside open findings by age; open findings by severity beside open findings by SLA state |
| **Remediation** | For remediation owners and engineering leads: what is past SLA, what breaches next, what to fix first, the fix rate, time to fix by priority, campaign progress and accepted risks ending |
| **Code security** | For AppSec: open code, dependency, secret, infrastructure-as-code and container findings, exposed secrets, known exploited dependencies, SLA, their age and mix |
| **Threat intel** | For threat intel: known exploited vulnerabilities and which are reachable, exposed crown jewels, attack paths, what to fix first and the emerging threats that affect you |
| **Platform operations** | For platform operators: key figures, what each source sent and what became of it, sensor health, noisy tools, findings by source and new assets, then ticket noise (below) |
| **Compliance and audit** | For compliance and audit: SLA adherence, findings past SLA, time to fix, a year of new against fixed, findings about to breach, accepted risks and how closes held |

Every template opens on its headline figures, then the widgets that say what
to do and the story behind them. The **Exposure flow** and **Intake and noise
reduction** widgets are in no template: add them from the gallery. A widget grouped
by something other than its metric's default is titled after both, for
example **Open findings by SLA state**.

**Use template** copies a template into your own dashboards; **New blank**
starts empty. A dashboard made from a template opens on the dashboard itself
and carries the template's description. Each saved dashboard card has
**Open**, **Customize** and a menu with **Edit details** (name, description and
one to four columns; widgets keep their share of the row), **Set as my
default** and **Delete**, which asks first. An earlier personal copy of a
template is offered the newer widgets or layout (see above); nothing changes
until you choose.

### Ticket noise

Four widgets show whether the tracker issues the platform makes help the teams
or swamp them. They are on the **Platform operations** template and in the
gallery under **Remediation and SLA**, and they work on organization dashboards
only: an issue can carry findings a member may not see, so on a personal
dashboard they say they cannot be measured.

| Widget | What it counts |
|---|---|
| **Tickets per team per week** | Issues made in the period, per week, for each owning team: the task's team, else the finding's team, else the team that owns its asset. Busiest teams first, at most 10. Above about three a week per developer, tickets turn into noise. |
| **Findings per ticket** | Issues made in the period by how many findings each carries: 1, 2 to 4, 5 or more. A task issue counts the task's current findings. Many single-finding issues for scanner findings mean findings are not grouped into tasks. |
| **Tickets out of step** | Now: open issues whose finding is already closed, and done issues whose finding is still open. Both should be zero. An issue whose state the platform never received is not counted. |
| **Ticket outcomes** | Of the findings behind an issue that were closed or came back in the period: the share that came back, the share that were false positives and the share that were duplicates. Shown from 10 closes. High shares mean issues are made too early. |

![The four ticket noise widgets: tickets per team per week, findings per ticket, tickets out of step and ticket outcomes]({{ site.baseurl }}/assets/images/user-guide/ticket-noise.png)
*Figure: The ticket noise widgets.*

They count only findings that every finding widget counts: none on a branch
only, on a deleted asset or on a private program's asset. An issue with no
such finding is left out.

### More widgets

The gallery also offers these widgets:

| Widget | What it counts |
|---|---|
| **Emerging threats affecting you** | Open emerging-threat alerts with at least one affected asset in scope, by level (immediate, digest, listed). Each level opens the emerging-threats list with that filter. Until an alert has ever affected your scope it says there is nothing to measure yet. |
| **Closure quality** | Findings fixed in the period by a person, and closed by the platform on its own; fixed findings that came back; the Ready to close proposals waiting now. Each row opens its list. |
| **Remediation campaign progress** | Active remediation campaigns, the latest first, with the share of their tasks done, counted over what you may see. Each row opens the campaign. |
| **False positives by tool** | Per tool, the share of the findings closed in the period that were false positives, for tools with at least 20 closes. Organization dashboards only. |
| **New on the attack surface** | Assets added in the period, by type, with the period before. |
| **Certificate expiry** | Certificates in scope that have expired or expire within 7, 30 or 90 days. |
| **Accepted risks ending** | Risk acceptances that end within 7 days, in 8 to 30 days, or later; the finding reopens when one ends. |
| **Discovery coverage** | The share of tracked assets with a recent successful scan; the uncovered assets are split by cause (no eligible sensor, sensor or proxy failure, paused, target did not answer, never run, overdue, out of scope), each opening the matching asset list. |
| **Sensors by state** | Your organization's sensors by state now: online, needs attention, late, stale, offline, idle, never connected, disabled or revoked, counted as the Sensors page counts them. Each state opens the sensors list filtered to it. It needs the sensors permission and is hidden while the sensors module is off. |
| **Compliance benchmarks** | The share of checked controls that passed, per benchmark, over the assets you can see. Benchmarks with the most failures come first. |

Each band or row opens the list it counts and follows your data scope on a
personal dashboard. Widgets of a module that is turned off for your
organization are not offered and are hidden on dashboards, including figures
stored before the module was turned off.

A scope with no finding yet shows every findings widget in one compact **No
data yet** state with the next step (import results or set up a scan), never
zeros or an empty chart, and the widget takes one row. Other empty widgets offer
the step that fills them: **Set up a scan** for emerging threats, attack
surface posture and compliance benchmarks, **Add a sensor** for the sensor
fleet and **Start a campaign** for campaign progress.

![The Dashboards page: your dashboards and the templates to start from]({{ site.baseurl }}/assets/images/user-guide/dashboards.png)
*Figure: Dashboards.*

### Fix next and the findings table

**Fix next** lists open P0 to P2 findings in fix order: priority, then severity,
then newest. It can be drawn as a list or as a findings table (priority, the
finding with its asset and a **KEV** chip, severity and SLA). The table shows the
list's count in its header, the list's filters as read-only chips, and "Top n of
total" with an **Open in Findings** link to the list it counts. A row with no
severity keeps a neutral dot, and a row with no SLA date says "No due date". Each
row carries the finding's EPSS probability as the shared EPSS bar when the feed
has a score for it; a snapshot stored before that field existed shows no bar until
it refreshes.

### Charts over time

The time-series charts (columns, area, line and new versus fixed) share one
tooltip. It shows the span of the bucket ("Week of Oct 20 – 26"), one row per
series in the order the marks are stacked with its colour, value and change
against the previous bucket, a **Total** for stacks, a **Net change** for new
versus fixed (the change, the Total and the Net change are green when better
and red when worse, using the widget's own direction; screen readers hear
"better", "worse" or "unchanged"), and folds series at zero into one line when a chart has three or
more series. It opens on hover, on keyboard focus of the chart (the arrow keys
move between buckets) and on tap.

### Customize a dashboard

1. Choose **Customize**. The dashboard switches to editing; **Undo**, **Redo**,
   **Add widget**, **Cancel** and **Save** sit in the toolbar, which stays in
   sight under the header while the widgets scroll.
2. **Add widget** opens the gallery: widgets grouped by goal (**CTEM**,
   **Exposure**, **Attack surface**, **Remediation and SLA** and **Threat
   intel**; **All** also offers a **Note**), with **Search widgets**. Each card shows a live preview from your own data.
3. Adding a widget opens its configuration: the **Metric**, filters (for
   example severity or KEV), **Group by**, the time **Range** and
   **Compare** with the previous period, the **Visualization** (only those
   that fit the data; the default is marked), a **Target** for single figures,
   and the **Title** (leave it empty to use the translated name). The preview
   at the top follows your changes. **Apply** keeps them, and the new widget is
   scrolled into view and focused. Story widgets (key figures, what would cut
   exposure most, the exposure flow, intake) are added full width.
4. Move and resize widgets with the buttons on each widget or by dragging its
   handle. With the keyboard, focus a widget and use the arrow keys to move it,
   Shift and the arrow keys to resize it, Enter to configure, D to duplicate
   and Delete to remove (with **Undo**). Ctrl+Z and Ctrl+Shift+Z (Cmd on a
   Mac) undo and redo.
5. **Save** stores the dashboard; **Cancel** drops every change.

### Stored dashboard figures and Refresh now

Dashboard figures are computed ahead of time from stored per-asset
facts and kept as a snapshot, so opening a dashboard does not recompute them:

- Each dashboard refreshes on its schedule (manual, every 5 or 15 minutes,
  hourly, every 6 hours or daily; the organization default is hourly) and
  shows when its figures were computed. Figures older than twice the schedule,
  or kept after a failed refresh, are marked stale.
- **Refresh now** recomputes a dashboard at once: once a minute per person and
  dashboard, and 30 times an hour per organization.
- A personal dashboard always shows your own data scope. When your access
  changes, the next open recomputes it for your new scope; figures computed for
  your earlier access are never shown.
- An organization dashboard shows organization-wide figures to everyone allowed
  to view it (`dashboards:org:view`, and its audience when one is set); lists of
  findings on it still leave out pentest findings of campaigns you are not a
  member of.

From v0.37.0 the dashboards, Program health and the Executive summary give the same open counts. Held findings are not
counted as open, and the net change also counts findings that were reopened, held or released, on the day it happened. A
period that began before the upgrade says from which date its change is complete.

The same data is available through the API for integrations:
`GET /api/v1/me/dashboards/{id}/data`, `GET /api/v1/organization/dashboards/{id}/data`,
`POST …/{id}/refresh`, `POST /api/v1/me/dashboards/widget-preview` and the
metric catalog at `GET /api/v1/me/dashboards/widget-catalog`. Details are in
[Dashboards](https://github.com/openctemio/openctem/blob/develop/server/docs/architecture/dashboards.md).

## My work

**My work** (`/my-work`) is your personal start page: what waits on you, your
team, and your requests. Each tab is one queue with its count, and the count is
always the total of the list it opens.

![The My work page on the Assigned to me tab: findings with their priority, severity, deadline and status]({{ site.baseurl }}/assets/images/user-guide/my-work.png)
*Figure: My work.*

- **Assigned to me**: open findings assigned to you or your groups, or on
  assets you own, the nearest SLA deadline first. **SLA due in 72 hours**
  narrows the list to the ones due soon (overdue included).
- **My team**: open findings held by the people who share a group with you, or
  by the group.
- **Awaiting my review** (when you can approve): false-positive and
  risk-acceptance requests you may decide. Each row shows who asked and why,
  what changed since the request (for example **now in CISA KEV**), and the
  facts to weigh. **Approve** asks you to confirm your sign-in; **Reject** asks
  for a reason. You never see your own requests here: another person decides
  them. With a row selected, `j` and `k` move, Enter opens the finding, `a`
  approves and `r` rejects.
- **Requested by me**: your requests waiting for a decision. **Remind
  approvers** (once an hour) or **Withdraw**.
- **Acceptances expiring**: accepted risks on your findings that end within
  30 days, when the finding reopens.
- **My tasks** (when you can read remediation): the open remediation tasks
  assigned to you or to one of your groups, earliest deadline first ([Mobilization](08-mobilization.md)).
- The SLA column shows the time left or past due (in hours under two days) and
  a shield when the known-exploited rule set the deadline.
- **View all** opens the same list on **Findings**; **Triage these** and the
  header's **Triage** button open triage mode.
- An empty queue suggests the next step, such as **Next: triage 4 new
  findings**.

## Notifications

**Notifications** (`/notifications`, from the bell's **View all notifications**)
lists the in-app notifications sent to you.

1. The header says how many are unread ("3 unread").
2. **Mark all as read** appears when something is unread. Under a severity filter it
   marks only the unread notifications of that severity, and says so ("Mark all
   Critical as read"); a list filtered to read notifications offers no button.
   `POST /api/v1/notifications/read-all` takes the list's `severity` and `type` for
   this; without them it marks everything. **Settings** opens your notification
   preferences (`/settings/me/notifications`).
3. Filter by severity (**All severities**, Critical, High, Medium, Low, Info) and
   by read state (**All**, **Unread**, **Read**). The filters and the page are in
   the address, so you can share a view. Changing a filter returns to the first
   page. The list stays up to date while the page is open.
4. Each row shows the title, type, severity and relative time; unread rows are
   highlighted. Clicking a notification that has a link opens the related item
   and marks it read.
5. Use **Previous** and **Next** to page (20 per page).

Empty states: "No notifications yet" or, when a filter matches nothing, "No
matching notifications".

## Your account

Your own account has its own area, **Your account**, outside the organization:
open **Account settings** from the avatar menu. It has four pages, **Profile**,
**Security**, **Preferences** and **Organizations** (the organizations you
belong to, your invitations and new organizations), and **Back to your
organization** at the top returns to the app. What concerns you inside one
organization (your role, leaving it, your notifications, your activity and
connected applications) is under **Organization settings › You**.

### Profile

**Profile** (`/account`) shows your name, phone number and email as rows. Choose
**Edit** on a row, change it and save (Enter saves, Escape cancels). **Email** is
read-only and shows **Verified** or **Unverified**. **Delete account** is the last
row: you confirm by typing your email address; it signs you out everywhere,
revokes your API keys and schedules the deletion in 14 days. Signing in again
within 14 days cancels it; after that your account leaves every organization and
your personal data is erased. It is refused while you are the only owner of an
organization: transfer ownership or delete the organization first.

(In v0.35.x the fields are a form with **Save changes**, and **Delete account**
is on the Security page.)

**Preferences** apply as soon as you change them. **Organizations** lists your
invitations first, then your organizations, each with **Open** and **Leave**.

### Security

**Security** (`/account/security`) shows whether your account is protected. While
two-factor authentication is off, the page starts with the call to turn it on.

![The Set up two-factor authentication dialog with the QR code blurred]({{ site.baseurl }}/assets/images/identity/two-factor-setup.png)
*Figure: Setting up two-factor authentication (the QR code and key are blurred here).*

- **Password** and sign-in methods are in one group. **Change password** opens a
  dialog for the **Current password**, the **New password** and its confirmation.
  Changing your password signs out every other session. The new password must
  meet the platform's password policy (12 characters minimum by default). SSO
  accounts change their password at their identity provider instead.
- **Two-factor authentication** (password accounts):
  - When it is **Off**, click **Set up**: scan the QR code (or type the secret)
    in an authenticator app, enter your **Current password** and the
    **Authentication code**, and click **Turn on**. Turning it on signs out your
    other sessions. Save the backup codes it shows, tick **I have saved my
    backup codes** and click **Done**.
  - When it is **On**, the card shows when you turned it on and how many backup
    codes are left. **New backup codes** issues a fresh set (your old codes stop
    working); **Turn off** asks for your password and a code, signs out every
    other session of your account (the page says so), and you receive an email
    about the change.
  - **Replace authenticator** moves two-factor to a new phone: confirm with your
    password and a current or backup code, scan the new QR code and enter the
    code it shows within 15 minutes. The current app keeps working until the new
    one is confirmed; then every backup code is replaced and your other
    sessions are signed out.
  - **Required by** an organization or **Required by the platform** means you
    cannot turn two-factor off: it is refused (`MFA_REQUIRED_BY_POLICY`) while an
    organization you belong to, or the platform's two-factor floor (also during
    its grace period), requires it, and the page names who requires it. The
    refusal is audited and never spends a backup code.
  - SSO accounts use their identity provider's two-factor settings.
- **Connected sign-in methods** (when the platform offers Google, GitHub or
  Microsoft sign-in): your password and each provider, **Linked** or **Not
  linked**. **Link** asks for the code from your authenticator app (or your
  password, if two-factor authentication is off; a backup code does not work),
  then sends you to the provider and back. **Unlink** asks for the same; your
  only way to sign in cannot be removed. An account without a password or
  authenticator app turns on two-factor authentication first. Organization single sign-on is shown as managed by
  your organization. You receive an email for every change.
- **Devices**: **This device** first, then the others grouped by browser, system
  and IP address. Open a group to sign out one session, or choose **Sign out
  other devices**. Both ask for confirmation.


See also [Two-factor authentication](../identity/two-factor.md).

### Preferences

**Preferences** (`/account/preferences`):

- **Appearance**: **Theme** (Light, Dark or System; System follows the light
  or dark setting of your device) and **Language** (English or Vietnamese; the
  page opens again in the new language when you save).
- **Findings**: whether your findings work views (Active, My queue, SLA
  breached) show **Informational findings**: **Organization's default**,
  **Show informational findings** or **Hide informational findings**. Needs
  triage never lists them; All findings and an Informational severity filter
  always do.
- Click **Save changes** in the bar at the bottom to keep your changes, or
  **Discard**.

The avatar menu also has **Language** and **Theme**, which change them at once.
From v0.32.0 theme and language are one setting per person, kept on the account:
every switch saves it, and every browser you sign in to applies it (the sign-in
sets the saved language before the first page).

### Notifications

**Notifications** (**Organization settings › You › Notifications**,
`/settings/me/notifications`) decides which notifications you
receive:

- **In-app notifications**: **Show in-app notifications** on or off.
- **Email me about my work**: email about your assignments, answers and
  deadlines, when your organization sends such email.
- **Severity filter**: the **Minimum severity** you are notified about.
- **Notification types**: switches for new findings, assignments, status
  changes, comments, mentions, scan started, completed or failed, asset
  discovered, member invited or joined, role changes, SLA breaches, system
  alerts, **Approval requests** (a false-positive or accepted-risk request waits
  for your decision), **AI application requests** and the **Approvals digest**
  (a daily summary of the requests waiting for you, also sent by email; muting it
  stops the email).

- **Watch what I take part in** (on by default): you start watching a finding or
  remediation task when you comment on it, change its status, are assigned it or
  request an approval on it, so you hear about what happens next. Turn it off to
  watch only what you add yourself with the bell; see
  [People on a finding](05-exposures-and-findings.md#a-single-finding).

Click **Save changes**. Organization-wide channels such as Slack or email are set
up by an administrator under
[Integrations](10-settings-and-integrations.md#notification-channels).

### Activity

**Activity** (**Organization settings › You › Activity**,
`/settings/me/activity`) is a read-only log of your recent account
actions, ten per page;
your signed-in devices are listed under **Security**.

### My connected AI apps

**My connected AI apps** (**Organization settings › You ›
My connected AI apps**, `/settings/me/connected-apps`; **Connected applications** before v0.38.0) lists the AI
applications you allowed to work with the organization's data as you. Disconnect one to end its access at
once. You also choose here whether an application asks before each change. See
[Connect an AI assistant](12-connect-an-ai-assistant.md).

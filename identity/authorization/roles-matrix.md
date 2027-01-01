---
title: "Role and permission matrix"
parent: "Authorization reference"
grand_parent: "Identity and access"
nav_order: 1
---

<!-- Generated from the OpenCTEM source by `go run ./cmd/gen-authz-docs` in server/. Do not edit by hand. -->

# Role and permission matrix

**Built-in roles** cannot be edited. Every new member starts as a viewer.

**Role templates** are starting points for custom roles (Settings > Roles > New role > Start from a template). A template grants nothing until a role is created from it, and nobody can create a role holding permissions they lack.

A person may hold several roles; their permissions are the union. Roles never decide which assets someone sees, except roles with full data access. Teams decide that.

| Role | Kind | Full data | For |
|---|---|---|---|
| **Owner** (`owner`) | built-in | yes | Full access to everything, including deleting the organization and changing administrators. Passes every permission check. |
| **Administrator** (`admin`) | built-in | yes | Administrative access to every feature except deleting the organization; only the owner manages other administrators. Passes every permission check. |
| **Member** (`member`) | built-in |  | Works with assets, findings, scans and remediation inside their data scope; no deletes, no administration, no change of the business unit of an asset group. |
| **Viewer** (`viewer`) | built-in |  | Read-only access inside their data scope. New members start here unless another role is chosen. |
| **Remediator** (`fixer`) | built-in |  | Fixes the findings of their team and those assigned to them: starts a fix, marks it applied, comments and asks security for a decision. Never closes, verifies or re-scores. |
| **Remediation lead** (`fix_lead`) | built-in |  | A remediator who also assigns findings and plans remediation tasks inside their data scope. |
| **Security analyst** (`security-analyst`) | template |  | Triages findings and exposures, assigns them, plans remediation tasks and verifies fixes. Keeps threat intelligence and leaked credentials current. May ask for a risk to be accepted but never accepts one, and does not run scans. |
| **Security lead** (`vulnerability-manager`) | template |  | Runs the daily work: everything a security analyst does, and assignment rules, scans, program cycles and SLA reports. Does not accept risk. |
| **Risk approver** (`risk-approver`) | template |  | Accepts or refuses what others ask for: risk acceptance, false positives and suppression rules. Maintains compliance assessments. Cannot triage or fix a finding, so the person who asks is never the person who decides. |
| **External tester** (`external-tester`) | template |  | A tester from another company: reads and writes the findings and retests of the campaigns they are a member of. Give the membership an end date and put the person in a team that holds only the assets under test. |
| **Application security engineer** (`appsec-engineer`) | template |  | Scans code and dependencies of their repositories, triages what is found, plans remediation tasks and runs the CI gate: gate policies, expected scans and break-glass. |
| **Tester** (`validation-engineer`) | template |  | Proves what can be exploited: pentest campaigns, attack simulations, control tests, targeted scans and retests, with their checklists and attacker profiles. Cannot accept risk or change scope. |
| **Bug hunter** (`researcher`) | template |  | Tests the bug-bounty programs the organization follows: programs, scans and findings of the programs whose team they belong to. Cannot re-score severity, change the organization's own scope or approve anything. |
| **Executive** (`executive`) | template |  | Reads dashboards, program cycles and reports of the assets their teams see. Changes nothing, and sees no configuration, scans or member lists. |
| **Program owner** (`program-lead`) | template | yes | Runs the program: cycles, priority rules and SLAs, and decides on risk, suppressions, scope changes and scan runs that need approval. Sees everything. Does not administer members, sensors or integrations. |
| **Auditor** (`auditor`) | template | yes | Reads everything, with the audit log and exports, and changes nothing. Give it to auditors with an end date. |
| **Scan operator** (`scan-operator`) | template |  | Schedules and runs scans and scan workflows against approved scope and watches their results. Cannot change scope, sensors, templates or findings. |
| **Bug-bounty triager** (`bounty-triager`) | template |  | Triages what researchers report: validates, de-duplicates, sets severity and status, assigns and comments. Never approves risk acceptance or suppressions and never changes program scope. |
| **Threat intelligence analyst** (`threat-intel-analyst`) | template |  | Maintains attacker profiles, threat actors and indicators, and records external exposures such as leaked credentials and lookalike domains. |
| **Detection engineer** (`detection-engineer`) | template |  | Turns validation results into defenses: reads simulations, control tests and the campaigns they observe, and records compensating controls and their test results. Does not run attacks or scans and does not change findings. |
| **Validation lead** (`validation-lead`) | template |  | Leads the validation program on top of a validation engineer's work: maintains methodology checklists and the attacker profiles exercises emulate. Never changes scope or approves risk. |
| **CI integrator** (`ci-integrator`) | template |  | Keeps pipelines connected to the CI gate: reads CI runs, their gate results, code host connections and scan profiles to troubleshoot an integration. Gate policies and break-glass are AppSec's call; CI trust that issues upload credentials stays with administrators. |
| **Sensor operator** (`sensor-operator`) | template |  | Watches the sensor fleet: sensor health, scan zones and the commands queued to sensors, and may ask a sensor for a health check. Restarts, updates, pairing, keys and zones stay with administrators. |
| **Remediation owner** (`remediation-owner`) | template |  | Fixes what is assigned to their team: comments, remediation steps, tickets and marking a fix applied. Requests risk acceptance with a justification. Follows the pentest campaigns they are a client of. Cannot re-score severity, verify their own fix, approve, delete or change scans. |
| **Remediation lead** (`remediation-lead`) | template |  | Plans the fixes of their team: remediation tasks in their scope (create, split, merge, tracker issue, mark fixed), assignment within the team and bulk status, besides everything a remediation owner does. Cannot re-score severity, verify a fix, approve or change scans. |

## Separation of duties

- The person who marks a fix applied (`findings:fix_apply`) is never the one who verifies it (`findings:verify`).
- Risk acceptance and false positives are requested with `findings:status` and decided with `findings:approve`; no template holds both.
- Suppression rules are written with `findings:suppressions:write` and approved with `findings:suppressions:approve`.
- Scope is widened with `attack_surface:scope:write` and approved with `attack_surface:scope:approve`.
- Nobody grants a role carrying a permission they do not hold; only the owner creates administrators.

## Permissions

Columns: built-in roles, then templates. Owner and administrator pass every check whatever their list says.

| Permission | Description | owner | admin | member | viewer | fixer | fix_lead | security-analyst | vulnerability-manager | risk-approver | external-tester | appsec-engineer | validation-engineer | researcher | executive | program-lead | auditor | scan-operator | bounty-triager | threat-intel-analyst | detection-engineer | validation-lead | ci-integrator | sensor-operator | remediation-owner | remediation-lead |
|---|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| `ai_access:manage` | Choose who can use AI: Put people and groups on the list of who can use AI, or take them off. Gives at most the level the person has on that list | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `ai_connections:manage` | See and end people's AI connections: See the AI applications that members connected, end a connection or let it do less | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `ai_knowledge:manage` | Manage AI Knowledge: Add, approve, reject, disable and delete knowledge sources and documents for AI agents | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `ai_knowledge:read` | View AI Knowledge: View the knowledge sources AI agents may retrieve and preview what an AI agent would retrieve | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `ai_settings:limit` | Pause AI and lower its limits: Pause AI, turn parts of it off and lower its limits. Turning on and raising stay with owners and administrators | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `ai_settings:read` | See AI settings: See how AI is set up: provider, limits, queue and the rules for outside AI applications. Never the key of the provider | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `ai_triage:read` | View AI Triage: View AI triage results | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `ai_triage:trigger` | Trigger AI Triage: Run AI triage on findings | ✓ | ✓ | ✓ |  |  |  | ✓ | ✓ |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `ai_work:take` | Give work to own AI agents: Let an AI agent the person connected themselves take the work they give it | ✓ | ✓ | ✓ |  |  |  | ✓ | ✓ |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `assets:components:read` | View Components: View software components | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ | ✓ |  |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ | ✓ |
| `assets:components:write` | Manage Components: Update component info | ✓ | ✓ | ✓ |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `assets:delete` | Delete Assets: Remove assets permanently | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `assets:export` | Export Assets: Export asset data | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `assets:groups:delete` | Delete Asset Groups: Remove asset groups | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `assets:groups:read` | View Asset Groups: View asset groups | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ | ✓ |  | ✓ | ✓ |  |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ |
| `assets:groups:write` | Manage Asset Groups: Create and update asset groups | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `assets:import` | Import Assets: Import assets from external sources | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `assets:read` | View Assets: View asset details and list | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ | ✓ |
| `assets:write` | Manage Assets: Create and update assets | ✓ | ✓ | ✓ |  |  |  |  | ✓ |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `attack_surface:paths:read` | View Attack Paths: View computed attack routes: attack-path scores and detail, exposure chains and threat models | ✓ | ✓ | ✓ |  |  |  | ✓ | ✓ |  |  |  | ✓ |  |  | ✓ |  |  |  | ✓ | ✓ | ✓ |  |  |  |  |
| `attack_surface:programs:read` | View Programs: View bug-bounty programs, their scope, rules and snapshots | ✓ | ✓ |  |  |  |  | ✓ | ✓ |  |  |  |  | ✓ |  |  |  |  | ✓ |  |  |  |  |  |  |  |
| `attack_surface:programs:write` | Manage Programs: Import, re-import, pause, resume and end bug-bounty programs and attest to their terms | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |
| `attack_surface:scope:approve` | Approve Scope Changes: Create effective scope entries and approve or reject scope requests and widenings | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |
| `attack_surface:scope:delete` | Delete Scope: Remove scope rules | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `attack_surface:scope:exclusions:approve` | Approve Scope Exclusions: Approve or reject a pending scope exclusion (it suppresses scanning) | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |
| `attack_surface:scope:read` | View Scope: View scope configuration | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ |  | ✓ | ✓ | ✓ |  |  | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ |  | ✓ |  |  |
| `attack_surface:scope:write` | Manage Scope: Configure scope rules | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `audit:read` | View Audit Logs: See audit history | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |
| `automations:publish` | Publish Automations: Make an automation live (with step-up, and a second publisher for high-risk rules), approve versions, roll back, change mode, switch on or off and delete automations | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `automations:read` | View Automations: View automations, their versions, runs and trace | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |
| `automations:write` | Edit Automations: Edit automation drafts, preview, validate and start manual runs | ✓ | ✓ |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `compliance:assessments:read` | View Compliance Assessments: View control assessments | ✓ | ✓ | ✓ | ✓ |  |  |  |  | ✓ |  |  |  |  |  | ✓ | ✓ |  |  |  |  |  |  |  |  |  |
| `compliance:assessments:write` | Manage Compliance Assessments: Update control assessments | ✓ | ✓ | ✓ |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `compliance:frameworks:read` | View Compliance Frameworks: View compliance frameworks and controls | ✓ | ✓ | ✓ | ✓ |  |  |  |  | ✓ |  |  |  |  |  | ✓ | ✓ |  |  |  |  |  |  |  |  |  |
| `compliance:mappings:read` | View Compliance Mappings: View finding-to-control mappings | ✓ | ✓ | ✓ | ✓ |  |  |  |  | ✓ |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |
| `compliance:mappings:write` | Manage Compliance Mappings: Create/delete finding-to-control mappings | ✓ | ✓ | ✓ |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `content:install` | Install Content: Install, update, pin, roll back and uninstall content packages; approve or reject the requests of others | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `content:publish` | Publish Private Content: Publish and revoke the organization's private content packages | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `content:read` | View Content Catalog: Browse the content catalog, installed packages and the trust status | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |
| `ctem:attacker_profiles:read` | ctem:attacker_profiles:read | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ |  |  |  | ✓ |  |  | ✓ |  |  |  | ✓ | ✓ | ✓ |  |  |  |  |
| `ctem:attacker_profiles:write` | ctem:attacker_profiles:write | ✓ | ✓ |  |  |  |  | ✓ | ✓ |  |  |  | ✓ |  |  | ✓ |  |  |  | ✓ |  | ✓ |  |  |  |  |
| `ctem:business_services:read` | ctem:business_services:read | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ | ✓ |  |  |  |  | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |
| `ctem:business_services:write` | ctem:business_services:write | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |
| `ctem:compensating_controls:read` | ctem:compensating_controls:read | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ | ✓ |  |  | ✓ |  |  | ✓ | ✓ |  |  |  | ✓ | ✓ |  |  |  |  |
| `ctem:compensating_controls:write` | ctem:compensating_controls:write | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  | ✓ |  |  |  |  |  |
| `ctem:cycles:read` | ctem:cycles:read | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ | ✓ |  |  | ✓ |  | ✓ | ✓ | ✓ |  |  |  | ✓ | ✓ |  |  |  |  |
| `ctem:cycles:write` | ctem:cycles:write | ✓ | ✓ | ✓ |  |  |  |  | ✓ |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |
| `ctem:priority_rules:read` | ctem:priority_rules:read | ✓ | ✓ |  |  |  |  |  | ✓ |  |  |  |  |  |  | ✓ | ✓ |  |  |  |  |  |  |  |  |  |
| `ctem:priority_rules:write` | ctem:priority_rules:write | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |
| `ctem:verification_checklists:read` | ctem:verification_checklists:read | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ |  |  |  | ✓ |  |  | ✓ | ✓ |  |  |  | ✓ | ✓ |  |  | ✓ | ✓ |
| `ctem:verification_checklists:write` | ctem:verification_checklists:write | ✓ | ✓ | ✓ |  |  |  | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `dashboard:read` | View Dashboard: View main dashboard | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `dashboards:org:manage` | Manage Organization Dashboards: Create, edit, order, delete organization dashboards and set their default, audience and refresh schedule | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |
| `dashboards:org:view` | dashboards:org:view | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |
| `findings:approve` | Approve Findings: Approve or reject finding status change requests | ✓ | ✓ |  |  |  |  |  |  | ✓ |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |
| `findings:assign` | Assign Findings: Assign findings to users/groups | ✓ | ✓ | ✓ |  |  | ✓ | ✓ | ✓ |  |  | ✓ |  |  |  |  |  |  | ✓ |  |  |  |  |  |  | ✓ |
| `findings:bulk_update` | Bulk Update: Update multiple findings at once | ✓ | ✓ | ✓ |  |  |  | ✓ | ✓ |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |
| `findings:comment` | Comment on Findings: Add, edit and delete comments on findings and react to comments | ✓ | ✓ | ✓ |  | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ | ✓ | ✓ |  | ✓ |  |  | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ |
| `findings:credentials:read` | View Credentials: View leaked credentials | ✓ | ✓ |  |  |  |  | ✓ | ✓ |  |  |  |  |  |  | ✓ | ✓ |  |  | ✓ |  |  |  |  |  |  |
| `findings:credentials:reveal` | Reveal Credential Secrets: Reveal the plaintext secret of a leaked credential (audited) | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `findings:credentials:write` | Manage Credentials: Update credential records | ✓ | ✓ |  |  |  |  | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |
| `findings:delete` | Delete Findings: Remove findings | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `findings:evidence:reveal` | Reveal Evidence Secrets: Reveal the masked secret values in finding evidence (step-up, audited) | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `findings:export` | Export Findings: Export findings data | ✓ | ✓ |  |  |  |  |  | ✓ |  |  |  |  | ✓ |  | ✓ | ✓ |  |  |  |  |  |  |  |  |  |
| `findings:exposures:delete` | Delete Exposures: Remove exposure records | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `findings:exposures:read` | View Exposures: View security exposures | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ | ✓ |  | ✓ | ✓ |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ |
| `findings:exposures:triage` | Triage Exposures: Triage and categorize exposures | ✓ | ✓ | ✓ |  |  |  | ✓ | ✓ | ✓ |  | ✓ |  |  |  | ✓ |  |  |  | ✓ |  |  |  |  |  |  |
| `findings:exposures:write` | Manage Exposures: Update exposure status | ✓ | ✓ | ✓ |  |  |  | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |
| `findings:fix_apply` | Mark Fix Applied: Mark findings as fix applied (dev/owner action) | ✓ | ✓ | ✓ |  | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ✓ | ✓ |
| `findings:lifecycles:write` | Manage Finding Lifecycles: Create and change finding sub-statuses and lifecycle schemes; publishing also needs a recent sign-in | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `findings:read` | View Findings: View security findings | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ | ✓ |
| `findings:remediation:read` | View Remediation: View remediation tasks | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ | ✓ |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ |
| `findings:remediation:write` | Manage Remediation: Create and update tasks | ✓ | ✓ | ✓ |  |  | ✓ | ✓ | ✓ |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |
| `findings:request` | Request Finding Decisions: Ask security to decide on a finding (false positive, risk acceptance) without the right to edit it | ✓ | ✓ | ✓ |  | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `findings:retest_checks:write` | Manage Finding Retest Checks: Attach, change and remove the custom check a finding's retest runs | ✓ | ✓ |  |  |  |  | ✓ | ✓ |  |  | ✓ | ✓ |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |
| `findings:severity` | Change Finding Severity: Change the severity and classification of findings | ✓ | ✓ | ✓ |  |  |  | ✓ | ✓ |  |  | ✓ | ✓ |  |  |  |  |  | ✓ | ✓ |  | ✓ |  |  |  |  |
| `findings:sources:retire` | Retire Import Sources: Stop using an import source: block its data and archive the findings only it reported, and restore it | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `findings:status` | Change Status: Update finding status | ✓ | ✓ | ✓ |  |  |  | ✓ | ✓ |  |  | ✓ |  | ✓ |  |  |  |  | ✓ |  |  |  |  |  | ✓ | ✓ |
| `findings:suppressions:approve` | Approve Suppressions: Approve suppression requests | ✓ | ✓ |  |  |  |  |  |  | ✓ |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |
| `findings:suppressions:delete` | Delete Suppression Rules: Remove suppression rules | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `findings:suppressions:read` | View Suppression Rules: View suppression rules | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ | ✓ |  | ✓ |  |  |  | ✓ | ✓ |  | ✓ |  |  |  |  |  |  |  |
| `findings:suppressions:write` | Manage Suppression Rules: Create and update rules | ✓ | ✓ |  |  |  |  | ✓ | ✓ |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `findings:triage` | Triage Findings: Triage and categorize findings | ✓ | ✓ | ✓ |  |  |  | ✓ | ✓ |  |  | ✓ |  | ✓ |  |  |  |  | ✓ | ✓ |  |  |  |  |  |  |
| `findings:verify` | Verify Findings: Verify and resolve fix-applied findings (security action) | ✓ | ✓ |  |  |  |  | ✓ | ✓ |  |  | ✓ | ✓ |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |
| `findings:views:share` | Share Saved Views With the Organization: Share a saved list view with every member of the organization (it runs as each viewer) | ✓ | ✓ |  |  |  |  |  | ✓ |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |
| `findings:vulnerabilities:read` | View Vulnerabilities: View vulnerability database | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ | ✓ |  |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ |
| `findings:write` | Update Findings: Modify finding details | ✓ | ✓ | ✓ |  |  |  | ✓ | ✓ |  |  | ✓ | ✓ | ✓ |  |  |  |  | ✓ | ✓ |  | ✓ |  |  | ✓ | ✓ |
| `integrations:api_keys:delete` | Delete API Keys: Revoke API keys | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `integrations:api_keys:read` | View API Keys: View API key list | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `integrations:api_keys:write` | Manage API Keys: Create and update API keys | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `integrations:manage` | Manage Integrations: Configure integrations | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `integrations:notifications:delete` | Delete Notifications: Remove notifications | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `integrations:notifications:read` | View Notifications: View notification settings | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `integrations:notifications:write` | Manage Notifications: Configure notifications | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `integrations:read` | View Integrations: View external integrations | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |
| `integrations:scm:delete` | Delete SCM Connections: Remove SCM integrations | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `integrations:scm:read` | View SCM Connections: View SCM integrations | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |
| `integrations:scm:write` | Manage SCM Connections: Configure SCM integrations | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `pentest:campaigns:delete` | Delete Pentest Campaigns: Delete pentest campaigns | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `pentest:campaigns:read` | View Pentest Campaigns: View penetration testing campaigns | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  | ✓ |  | ✓ |  |  | ✓ | ✓ |  |  |  | ✓ | ✓ |  |  | ✓ | ✓ |
| `pentest:campaigns:write` | Manage Pentest Campaigns: Create and edit pentest campaigns | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |
| `pentest:checklists:manage` | Manage Pentest Checklists: Create, import, edit and archive the organization's pentest methodology checklist templates | ✓ | ✓ |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |
| `pentest:findings:delete` | Delete Pentest Findings: Delete pentest findings | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `pentest:findings:read` | View Pentest Findings: View pentest findings | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  | ✓ |  | ✓ |  |  | ✓ | ✓ |  |  |  | ✓ | ✓ |  |  | ✓ | ✓ |
| `pentest:findings:write` | Manage Pentest Findings: Create and edit pentest findings | ✓ | ✓ | ✓ |  |  |  |  |  |  | ✓ |  | ✓ |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |
| `pentest:reports:write` | Manage Pentest Reports: Generate and manage pentest reports | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |
| `pentest:retests:read` | View Pentest Retests: View retest history | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  | ✓ |  | ✓ |  |  |  | ✓ |  |  |  |  | ✓ |  |  |  |  |
| `pentest:retests:write` | Manage Pentest Retests: Create and update retests | ✓ | ✓ | ✓ |  |  |  |  |  |  | ✓ |  | ✓ |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |
| `pentest:templates:read` | View Pentest Templates: View finding templates | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  | ✓ |  | ✓ |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |
| `pentest:templates:write` | Manage Pentest Templates: Create and edit finding templates | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |
| `reports:manage` | Manage Report Schedules: Pause, resume and delete report schedules created by other members and see their recipients | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `reports:read` | View Reports: View reports and analytics | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ | ✓ |  | ✓ | ✓ |  | ✓ | ✓ | ✓ |  |  | ✓ | ✓ | ✓ |  |  |  | ✓ |
| `reports:write` | Create Reports: Generate custom reports | ✓ | ✓ | ✓ |  |  |  |  | ✓ | ✓ |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |
| `scans:approve` | Approve Scans: Approve or reject scan approval requests and start emergency runs | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |
| `scans:ci:override` | Override the CI Gate: Let one commit pass the CI gate for a limited time (break-glass, audited) | ✓ | ✓ |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:ci:policy` | Manage CI Gate Policies: Create, change and delete CI gate policies and coverage expectations (loosening needs step-up) | ✓ | ✓ |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:ci:read` | View CI Runs: See CI runs, their verdicts, the CI trust configurations and the gate policies | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  | ✓ |  |  | ✓ |
| `scans:ci:runs:read` | View CI Runs Only: See the CI runs of repositories in their data scope and why a run failed, without CI connections, trust rules and gate policies | (✓) | (✓) |  |  |  |  | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |
| `scans:ci:write` | Manage CI Trust and Gate: Create, change and delete CI trust configurations and gate policies (owner and administrators only) | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:content:read` | View Content Packs: View content packs (templates, rules, wordlists), their lint results and archives | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |
| `scans:content:write` | Manage Content Packs: Upload and revoke content packs | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:delete` | Delete Scans: Remove scan history | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:execute` | Execute Scans: Trigger new scans | ✓ | ✓ | ✓ |  |  |  |  | ✓ |  |  | ✓ | ✓ | ✓ |  |  |  | ✓ |  |  |  | ✓ |  |  |  |  |
| `scans:profiles:delete` | Delete Scan Profiles: Remove scan profiles | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:profiles:read` | View Scan Profiles: View scan profiles | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ |  |  | ✓ | ✓ | ✓ |  |  |  | ✓ |  |  |  | ✓ | ✓ |  |  |  |
| `scans:profiles:write` | Manage Scan Profiles: Create and update scan profiles | ✓ | ✓ | ✓ |  |  |  |  | ✓ |  |  | ✓ |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |
| `scans:read` | View Scans: View scan history and results | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ |  |  | ✓ | ✓ | ✓ |  | ✓ | ✓ | ✓ |  |  |  | ✓ | ✓ | ✓ | ✓ | ✓ |
| `scans:secret_store:delete` | Delete Secrets: Remove secrets | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:secret_store:read` | View Secret Store: View secret store | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:secret_store:write` | Manage Secret Store: Create and update secrets | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:sources:approve` | Approve Rule Source Snapshots: Promote, reject and roll back rule source snapshots | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:sources:delete` | Delete Sources: Remove data sources | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:sources:read` | View Sources: View data sources | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |
| `scans:sources:write` | Manage Sources: Configure data sources | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:templates:delete` | Delete Scanner Templates: Remove scanner templates | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:templates:read` | View Scanner Templates: View scanner templates | ✓ | ✓ | ✓ | ✓ |  |  |  | ✓ |  |  | ✓ |  | ✓ |  |  |  | ✓ |  |  |  |  |  |  |  |  |
| `scans:templates:write` | Manage Scanner Templates: Create and update templates | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:tenant_tools:read` | View Tool Configs: View tenant tool configurations | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |
| `scans:tenant_tools:write` | Manage Tool Configs: Configure tenant tools | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:tools:delete` | Delete Tools: Remove tools | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:tools:read` | View Tools: View available tools | ✓ | ✓ | ✓ | ✓ |  |  |  | ✓ |  |  | ✓ |  |  |  |  |  | ✓ |  |  |  |  | ✓ | ✓ |  |  |
| `scans:tools:write` | Manage Tools: Configure tool settings | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:windows:manage` | Manage Scan Windows: Create, edit and delete scan window policies: when scans may touch which targets | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:windows:override` | scans:windows:override | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:workflows:delete` | scans:workflows:delete | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `scans:workflows:read` | scans:workflows:read | ✓ | ✓ | ✓ | ✓ |  |  |  | ✓ |  |  | ✓ |  | ✓ |  |  |  | ✓ |  |  |  |  |  |  |  |  |
| `scans:workflows:write` | scans:workflows:write | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |
| `scans:write` | Manage Scans: Configure scan settings | ✓ | ✓ | ✓ |  |  |  |  | ✓ |  |  | ✓ | ✓ | ✓ |  |  |  | ✓ |  |  |  | ✓ |  |  |  |  |
| `sensors:approve` | Approve Sensors: Approve a pairing request: bind a sensor key to this organization (with re-authentication) (owner and administrators only) | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `sensors:commands:read` | View Commands: View sensor commands | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  | ✓ |  |  |
| `sensors:commands:write` | Send Commands: Send commands to sensors | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |
| `sensors:delete` | Delete Sensors: Remove sensors (owner and administrators only) | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `sensors:egress:delete` | Delete Sensor Proxies: Delete proxy pools (owner and administrators only) | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `sensors:egress:read` | View Sensor Proxies: View proxy pools, their endpoints and health, and which sensors use them | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `sensors:egress:write` | Manage Sensor Proxies: Create and change proxy pools and their credentials, and choose the network path of sensors (owner and administrators only) | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `sensors:grant:narrow` | Narrow Sensor Grants: Narrow what a sensor may do (zones, tools, tier, targets, credentials, push ingest) and demote its trust level (owner and administrators only) | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `sensors:grant:widen` | Widen Sensor Grants: Widen what a sensor may do and promote its trust level (audited, all administrators notified) (owner and administrators only) | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `sensors:pair` | Pair Sensors: Look up a pairing code, expect a sensor and deny pairing requests (owner and administrators only) | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `sensors:read` | View Sensors: View sensors | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  | ✓ |  |  |
| `sensors:revoke` | Revoke Sensors: Revoke a sensor or one of its keys (owner and administrators only) | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `sensors:write` | Manage Sensors: Configure sensors (owner and administrators only) | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `sensors:zones:delete` | Delete Scan Zones: Delete scan zones (owner and administrators only) | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `sensors:zones:read` | View Scan Zones: View scan zones, their ranges, assigned sensors and coverage | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  | ✓ |  |  |
| `sensors:zones:write` | Manage Scan Zones: Create and edit scan zones and assign sensors to them (owner and administrators only) | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `service_accounts:manage` | Manage Service Accounts: Create and delete service accounts and mint and delete their API keys | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `settings:read` | View Settings: See workspace configuration | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ | ✓ |  | ✓ | ✓ |  |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ |
| `settings:sla:delete` | Delete SLA: Remove SLA policies | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `settings:sla:read` | View SLA: View SLA policies and status | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ |  |  | ✓ | ✓ | ✓ |  |  |  |  |  |  |  | ✓ | ✓ |
| `settings:sla:write` | Manage SLA: Create and update SLA policies | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |
| `settings:write` | Update Settings: Modify settings | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `team:assignment_rules:delete` | Delete Assignment Rules: Remove assignment rules | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `team:assignment_rules:read` | View Assignment Rules: View assignment rules | ✓ | ✓ |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `team:assignment_rules:write` | Manage Assignment Rules: Create and edit rules | ✓ | ✓ |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `team:delete` | Delete Team: Remove team permanently | ✓ | (✓) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `team:groups:assets` | Manage Group Assets: Assign assets to groups | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `team:groups:delete` | Delete Groups: Remove groups | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `team:groups:members` | Manage Group Members: Add/remove group members | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `team:groups:read` | View Groups: See groups list | ✓ | ✓ | ✓ | ✓ |  |  |  | ✓ |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |
| `team:groups:write` | Manage Groups: Create and edit groups | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `team:members:invite` | Invite Members: Send invitations | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `team:members:read` | View Members: See team members | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ | ✓ |  | ✓ | ✓ |  |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ |
| `team:members:write` | Manage Members: Change roles, remove members | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `team:read` | View Team Settings: See team configuration | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `team:roles:assign` | Assign Roles: Assign roles to users | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `team:roles:delete` | Delete Roles: Remove custom roles | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `team:roles:read` | View Roles: See available roles | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  |  |
| `team:roles:write` | Manage Roles: Create and edit custom roles | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `team:update` | Update Team: Modify team settings | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `threat_intel:read` | View Threat Intel: View threat intelligence | ✓ | ✓ | ✓ | ✓ |  |  | ✓ | ✓ |  |  |  | ✓ |  |  | ✓ |  |  |  | ✓ | ✓ | ✓ |  |  |  |  |
| `threat_intel:write` | Manage Threat Intel: Configure threat intel sources | ✓ | ✓ |  |  |  |  | ✓ | ✓ |  |  |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |
| `validation:read` | View Validation: View penetration testing | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  |  |  | ✓ |  |  |  | ✓ |  |  |  | ✓ | ✓ |  |  |  |  |
| `validation:write` | Manage Validation: Configure pentest settings | ✓ | ✓ | ✓ |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |  |  |  |  | ✓ |  |  |  |  |

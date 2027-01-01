---
title: Bug bounty reports
parent: Integration flows
grand_parent: How it works
nav_order: 7
description: How a report from your bug bounty or disclosure program becomes a finding, how it is checked against what you already knew, and how programs you test on bring their scope in.
---

# Bug bounty reports
{: .no_toc }

Bug bounty touches the platform in two directions. Reports that researchers
send to **your** bug bounty or disclosure program are filed as findings with
the source **Bug bounty**, so they follow the normal finding lifecycle. And
programs **your team tests on** (Scoping > Programs) bring their published
scope in as scope entries and assets. The platform pays no rewards, holds no
researcher accounts and sends no messages to researchers.

1. TOC
{:toc}

## The flow

### A report your program received

```mermaid
sequenceDiagram
  autonumber
  actor T as Triager
  participant P as Platform
  participant F as Findings
  T->>P: create a finding, source Bug bounty, with the report:<br/>intake, ref, researcher handle, reported severity, state
  P->>P: Update Findings permission, asset in your data scope,<br/>reward or disclosure needs Triage Findings
  P->>P: validate the report: https link never fetched,<br/>no control or invisible characters
  alt the same intake and ref already filed
    P-->>T: 409, nothing about the other finding
  else new
    P->>F: finding with the report object (audited)
  end
  T->>P: duplicate candidates for this finding
  P->>F: same asset or host, shared CWE, CVE or path,<br/>only findings you may see
  P-->>T: up to 20 candidates, known before the report?
  T->>P: mark duplicate, or confirm and fix as usual
```

1. A triager files the report as a finding with the source **Bug bounty**
   (**Create finding** in the console; the report fields `intake`, `ref`,
   researcher handle, reward and disclosure are set through the API). It needs
   the **Update Findings** permission (`findings:write`); reward and
   disclosure also need **Triage Findings** (`findings:triage`).
2. The pair (intake, ref) is unique in your organization, so the same report
   is never filed twice. A changed report replaces the object on the same
   finding (`PUT /api/v1/findings/{id}/bounty-report`), audited with the old
   and new values.
3. **Duplicate candidates** (`GET /api/v1/findings/{id}/duplicate-candidates`,
   Triage Findings) lists up to 20 findings on the same asset or host that
   share a CWE, a CVE or a path, and says whether you knew about it before the
   report arrived. A person decides.
4. The report's own state never moves the finding. The finding's severity is
   the triager's; the reporter's severity is kept as a claim.
5. AI triage reads a bug bounty finding only when a person asks: automatic
   triage and automations skip it, and its result proposes nothing.

### Importing a file of reports

The import route reads the generic `bounty_report` file (JSON
`{"bounty_reports": [...]}`, or CSV with the format chosen). Each record a
person uploads becomes a finding with the source **Bug bounty** and its report
object, with the protections above. A record whose intake and ref another
finding already holds is refused for that row and listed on the receipt. The
reward and disclosure are kept only when the person who uploads can triage
findings (`findings:triage`). Reports from a sensor, a connector or CI never
become bug bounty findings.

### A program your team tests on

```mermaid
sequenceDiagram
  autonumber
  actor R as Researcher or admin
  participant P as Platform
  participant S as Scope
  participant A as Assets
  R->>P: Scoping > Programs: paste, file or followed public program
  P->>P: parse items: in scope, out of scope, not scannable,<br/>scope guardrails
  P-->>R: preview with the terms hash
  R->>P: import, accepting that hash
  P->>P: hash equal to the server's? else refused
  P->>S: program scope entries and program exclusions,<br/>program group with you as member
  P->>A: program targets ingested as assets
  P->>P: scans of program-only targets: your own sensors only,<br/>program windows, headers and rate limit
```

1. Importing or re-importing a program needs the program write permission
   (`attack_surface:programs:write`), and a recent sign-in when your organization
   asks for re-verification on sensitive actions. Your acceptance of
   the program's terms (link, rules, scope) takes the place of a second
   approver; changed terms need a new acceptance.
2. A followed public program comes from a signed feed, which has
   [no release yet](../../operations/feeds.md#status). Narrowing applies at
   once; widening waits until a member accepts the new terms.
   A program's in-scope items must be public internet targets. Preview, import,
   re-import, accepting a changed scope and confirming a suggested target answer
   `400 PROGRAM_TARGET_NOT_PUBLIC` and name the items when one is or overlaps a
   private, carrier-grade NAT, loopback, link-local, unique-local, multicast or
   reserved range, or is a name that exists only inside a network (`localhost`,
   `*.local`, `*.internal`). A followed program's feed change never creates such an
   entry. Out-of-scope items are kept as the program's exclusions. Add internal
   networks to the organization's own scope instead.
   When a member who sees only part of the assets imports, re-imports, accepts or
   reactivates a program, an entry that overlaps your organization's own scope
   waits for approval by somebody with access to all assets. The preview shows
   which ones wait.
3. Program targets become assets, seen by the program's members and the
   organization's owners. A scan of a target only a program covers runs on
   your own sensors, never on platform sensors, and carries the program's
   testing windows, headers and rate limit.
4. Findings from those scans are ordinary scan findings: see
   [From sensor result to findings](../results/result-ingest.md).

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| The same intake and ref are already filed | 409 | Open the existing finding; a re-filed report updates it |
| Reward or disclosure without Triage Findings | 403 `TRIAGE_PERMISSION_REQUIRED` | Ask a triager |
| The report link is not https or has odd characters | 400 naming the field | Fix the link |
| AI triage from an automation on a report | 403 `AI_POLICY_RESTRICTED` | A person asks for triage |
| A program import with a stale terms hash | Refused | Preview again and accept the current terms |
| A scope sync cannot read the program's scope file or researcher API | The sync fails in one fixed sentence (could not connect, timed out, certificate not trusted, credentials refused, not found, rate limited or server error); the detail is in the server log | Check the address and the token. Both are read from public addresses only: a range opened under the console's **Private networks** does not apply, so a scope file on a private address, or on a name that resolves to one, fails with "could not connect" |
| Two programs set different headers for one target | `PROGRAM_RULES_CONFLICT` | Narrow the scan to one program's targets |

## Security

- Reporter text is untrusted: it is stored as data, rendered through the
  Markdown sanitizer, and never sent to AI unless a person asks.
- The report keeps a researcher handle only, no e-mail or name. Its link is
  never fetched by the platform.
- Report findings and duplicate candidates are limited to your organization
  and your data scope. The 409 for a repeated report reveals only that the
  report id is filed.
- Program entries authorize scans only while the program is active, and only
  on your own sensors. Private programs' assets and findings are hidden from
  everyone but their members and the owners.

## Related

- [Programs and letters](../../user-guide/03-scoping.md#programs-and-letters)
- [Bug-bounty programs permissions](../../identity/authorization/features/programs.md)
- [Finding import](finding-import.md)
- [AI triage of findings](../remediation/ai-triage.md)

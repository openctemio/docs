---
title: Attack surface decisions
parent: Attack surface flows
grand_parent: How it works
nav_order: 2
description: How a discovered name or address is confirmed as yours, added to scope, kept as a dependency, or marked not ours, and what each decision changes.
---

# Attack surface decisions
{: .no_toc }

Discovery finds names and addresses that may or may not be yours. A name a
permanent scope entry covers is confirmed by itself. Everything else waits
for a person in **Attack surface > Review**. A decision changes what the
platform may scan, which findings stay open and what your inventory counts.

1. TOC
{:toc}

## The flow

### How a name gets its attribution

```mermaid
stateDiagram-v2
  [*] --> needs_review: found under your domain, not verified
  [*] --> candidate: weak evidence, for example a certificate name
  [*] --> confirmed: under a verified domain
  needs_review --> confirmed: a permanent scope entry covers it
  candidate --> confirmed: a permanent scope entry covers it
  needs_review --> confirmed: a person confirms
  candidate --> confirmed: a person confirms
  needs_review --> rejected: Not ours
  candidate --> rejected: Not ours
  needs_review --> dependency: a person decides
  needs_review --> monitor_only: a person decides
  confirmed --> rejected: Not ours
  rejected --> evidence: Undo
  evidence --> needs_review
  evidence --> confirmed
  evidence --> [*]: no evidence left, record removed
  state "The evidence decides again" as evidence
```

1. Evidence sets the first state. A name under a verified domain is
   confirmed. A name under one of your domains that you did not verify
   needs review. A name seen only on a certificate is a candidate.
2. A permanent scope entry that covers the name confirms it with no review.
   This runs after every scope change that could confirm names, and every
   6 hours.
3. Otherwise a person decides: **Ours**, **Ours, on third-party
   infrastructure** (your name on a provider's infrastructure), **Watch only**
   or **Not ours**. A person's decision always wins; automation never changes it.

### What a decision does

```mermaid
sequenceDiagram
  autonumber
  actor A as Analyst
  box Platform
  participant Q as Decisions
  participant S as Scope
  participant E as After the decision
  end
  A->>Q: decide on up to 200 names
  Q->>Q: keep only names you may see in your organization
  alt Confirm as ours
    Q->>S: add the exact scope entry
    S-->>Q: added, exists, covered or refused
  end
  Q->>Q: store the decision, audited
  Q->>E: follow-ups
  alt Not ours
    E->>E: resolve the name's open discovery exposures
    E->>E: close its findings as out of scope
  end
  E->>E: recompute priority within two minutes
```

1. You decide on one name or up to 200 at once. Names outside your data
   scope or another organization's names are answered as not found.
2. **Ours** first adds the exact scope entry for each domain,
   subdomain or public address, with the usual scope approvals and one audit
   event per entry. It adds nothing when your
   organization turned this off, when scan approval is Strict, or when you
   cannot write scope. Services, certificates and web pages follow their
   host and get no entry of their own.
3. The decision is stored and audited.
4. **Not ours** resolves the name's open Certificate Transparency and DNS
   check exposures, and those of the names under it. Its findings are
   closed as out of scope (never counted as fixed). The name is remembered
   for 12 months so discovery does not propose it again.
5. Every decision recomputes the priority of the asset's findings within two
   minutes.
6. **Undo** of Not ours lets the evidence decide again; findings closed as
   out of scope reopen to the status they had.

### Addresses behind your names

```mermaid
flowchart TD
  A["Address one of your<br/>in-scope names resolves to"] --> C{"Already covered<br/>by a scope entry?"}
  C -- yes --> X["Not offered"]
  C -- no --> E{"CDN, edge range, provider<br/>network, 3+ of your domains,<br/>or another organization's network?"}
  E -- yes --> SH["Listed as shared, not offered"]
  E -- no --> O["Offered with an ownership band:<br/>high, medium, low or unknown"]
  O --> G["Grouped by network:<br/>your prefix, a network, a /24 or /48 block"]
  G --> P["A person decides the group, a selection<br/>or all, or answers: is this network yours?"]
```

An address is never added to scope because a name points at it: dangling
records, shared hosting and released cloud addresses would make a scan
probe a third party. The **Addresses your in-scope names resolve to** card
offers the others with their ownership evidence, strongest first.

### One decision per network

The card groups the addresses so you decide a network once, not each
address:

| Group | What it is | What you can do |
|---|---|---|
| **Your prefix** | inside a prefix your own network seed announces | **Add range** (one entry for the prefix), **Not ours** |
| **Your network** | in one of your network seeds | **Add N addresses**, **Not ours** |
| A network (AS and holder) | a known network you have not declared | **Add N addresses**, and **Is this network yours?** (**Ours** / **Not ours**) |
| A /24 or /48 block | no network data yet | **Add N addresses**, **Not ours** (a block is never added as a range) |
| Announced by another organization | shared: not offered | **Is this network yours?** table: **Ours**, **Not ours**, and in More **Add only these addresses** / **Mark only these addresses not ours** |
| A provider, shared hosting | CDN, edge, hosting or cloud provider space | **Add to scope anyway**, **Not ours** |

Each group shows how many addresses it holds, the in-scope names that point
at them and its evidence (for example "In your own prefix", "No network data
yet", "New, first seen less than a day ago"). Select addresses across groups
for **Add selected** or **Not ours**, or use **Add all**. Every action opens
a dialog that lists exactly what is added or marked, and every decision has
an **Undo**.

**Is this network yours?** **Ours** records the network (its AS, or its
holder's name) as one of your network seeds: its addresses, now and later,
are then added automatically when the evidence is strong, through your
approval rules. **Not ours** marks the group's addresses not yours and the
question is not asked again (**Ask me again** undoes it).

The networks another organization announces are listed in one table: the
network (AS number and the organization that announces it), how many of
your addresses are in it (open the count to list them with the ports seen),
and the names they were seen from. They get passive checks only and are
never scanned as yours until you answer. Besides **Ours** and **Not ours**,
a row's More menu has two narrower decisions that leave the network question
open, so addresses that join the network later are asked about again:

- **Add only these addresses** adds the listed addresses to scope without
  claiming the network (you tick that they are third-party addresses first).
- **Mark only these addresses not ours** marks the listed addresses without
  answering for the network.

Select several networks to **Mark as ours** or **Mark as not ours** at once.
One dialog lists them; each network is still recorded, checked and audited
on its own, the toast's **Undo** reverses all of them, and if some could not
be saved the toast says how many. Each open network question counts as one
decision on the Review tab and sidebar badge, so the tab never says "Nothing
to decide" while a question waits.

The server accepts only addresses and ranges that are on your own card: an
address of another organization, one outside your data scope, one already in
scope or a range that is not your own announced prefix is refused, and
nothing is written. A shared or provider address is never part of a bulk
add. With scope approvals on, every added entry waits for your approvers.

### Why "No network data yet"

An address's network (AS, holder, announced prefix) comes from the network
lookup your sensor runs in discovery runs and every week for each address.
An address that a DNS answer just created has none until that lookup runs.
The weekly lookup also reaches addresses that no scope entry covers, as long
as one of your in-scope names points at them: it reads public routing data
and sends nothing to the address.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| Your organization asks for re-verification and you have not confirmed | The confirm asks you to sign in again; nothing is saved | Re-authenticate and confirm again |
| A scope entry is refused | The result lists it as refused with the reason (guardrail, deny list) | Ask a scope approver, or check the guardrails |
| You can confirm but not write scope | The name is confirmed, no entry is added | Ask someone with scope write to add the entry |
| A name you rejected comes back | It came back with a new kind of evidence | Check the evidence, reject again |

## Security

- **Organization isolation.** Every read and write is limited to your
  organization and your data scope. A name you cannot see answers as not
  found.
- **Confirming is not authorizing.** Only a scope entry authorizes the full
  scan everywhere. A confirmed name outside every entry gets what **Scan
  unclassified assets** allows
  ([Unclassified assets](../../scanning/scope.md#unclassified-assets)).
- **Re-authentication.** Adding scope entries needs a fresh sign-in when
  the organization asks for re-verification on sensitive actions (off by
  default), and every entry and decision is audited.
- **Automation never overrides a person.** The scope join and later
  evidence only raise automatic records.

## Related

- [Attack surface monitoring: Review](../../scanning/easm.md#review)
- [Attack surface: Review](../../user-guide/04-discovery.md#review)
- [Scope and authorization to scan](../../scanning/scope.md)
- [CDN and shared hosting](cdn-edge.md)
- [Finding status lifecycle](../results/finding-lifecycle.md)

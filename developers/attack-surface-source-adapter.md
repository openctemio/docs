---
title: Write an attack-surface source adapter
parent: Developers
nav_order: 11
---
{% raw %}

# Write an attack-surface source adapter

An edge sensor watches your internet-facing assets from outside your network and brings the
results in. What it observes comes from a **source adapter**. The sensor's own discovery tools
are one adapter. You can write another, for example one that reads an attack-surface product
you already pay for, and the platform treats its results exactly like the built-in ones.

The platform never knows which adapter produced a record. It receives sealed pages of
[CTIS](https://github.com/openctemio/ctis) reports, each page labelled with the adapter's id.
You write no platform code and no console code.

{: .note }
The published sensor runs only its built-in adapter, and there is no setting that adds another. To
run your adapter today, build your own edge program with the SDK.

## What an adapter is

An adapter is a Go type that implements `edgesync.Source` from
[sdk-go](https://github.com/openctemio/sdk-go) (`pkg/edgesync`):

```go
type Source interface {
    // Describe returns the manifest.
    Describe() Manifest
    // Pull returns observations after cursor (nil: from the start) and the
    // cursor to continue from.
    Pull(ctx context.Context, run Run, cursor []byte) (Batch, []byte, error)
}
```

- `Describe` returns a **manifest**:
  - `ID`: a lower-case id such as `acme.asm`;
  - `Name`, `Version`;
  - `Emits`: the asset types you report (`domain_name`, `ip_address`, `service`, `web_origin`,
    `certificate`) and `finding`;
  - `Capabilities`: what your adapter does, one kind of act each, at major version 1 (for example
    `discover.subdomains@1`);
  - `ConfigSchema`: a JSON Schema of your settings. Mark secrets `"writeOnly": true`; their values
    are read on the host that runs the adapter, never sent to the platform;
  - `RateLimit`: how fast you call the systems you read;
  - `Label`: the provenance label shown on every record ("Acme ASM").
- `Pull` gets a `Run` and your last cursor:
  - `Run.Scope` is the public scope the organization signed: roots, ranges, exclusions and the
    entries allowed active checks;
  - `Run.Active` is false when active checks are not allowed now;
  - `Run.Snapshot` asks for the full picture instead of changes.

  It returns a `Batch` of CTIS reports, items you stopped seeing (`Gone`, which the platform
  reads as "not seen", never as "fixed"), and your next cursor (at most 64 KiB).

## The rules your adapter must follow

1. **Work only inside the scope.** Ask only about names under `Scope.Roots` and addresses in
   `Scope.Ranges`, never anything in `Scope.Exclusions`. Run an active check only where
   `Scope.ActiveAllowed` says yes.
2. **Report nothing internal.** The edge filters every report anyway (`edgesync.FilterReport`):
   internal addresses (RFC 1918, loopback, link-local, unique local and the rest), internal names
   (`.local`, `.internal`, `.corp`, single labels…), names outside the scope and asset types that
   are not visible from the internet are dropped and counted. The conformance kit fails an
   adapter that emits any of them.
3. **Use the mapping helpers for identity.** `edgesync.DomainAsset`, `AddressAsset`,
   `ServiceAsset`, `OriginAsset` and `CertificateAsset` give every asset its canonical value and
   reference, so the same host seen by your adapter, the built-in tools and an internal scan
   becomes one asset and one finding. `edgesync.Severity`, `CVE` and `CWE` normalize the rest.
4. **Keep credentials on the host.** Your adapter runs on the edge host, or on the relay host
   inside your network when the product you read is itself a service on the internet. Read API
   keys from files there. Nothing you hold is sent to the platform.
5. **Your data is evidence.** The platform never widens scope, authorizes a scan, overrides a
   person's decision or closes another source's finding because of an adapter's record.

## A minimal adapter

The SDK ships a skeleton in
[`pkg/edgesync/example`](https://github.com/openctemio/sdk-go/tree/main/pkg/edgesync/example).
Its core:

```go
func (s *Source) Pull(_ context.Context, run edgesync.Run, _ []byte) (edgesync.Batch, []byte, error) {
    r := ctis.NewReport()
    r.Metadata.Channel = ctis.ChannelCollector
    r.Tool = &ctis.Tool{Name: "acme-asm", Version: "1.0.0"}
    for _, rec := range s.records() { // your API call
        if !run.Scope.InScope(rec.Host) {
            continue
        }
        host, err := edgesync.DomainAsset(rec.Host)
        if err != nil {
            continue
        }
        r.Assets = append(r.Assets, host)
        if rec.Issue != "" {
            r.Findings = append(r.Findings, ctis.Finding{
                Type: ctis.FindingTypeMisconfiguration, Title: rec.Issue,
                Severity: edgesync.Severity(rec.Severity), AssetRef: host.ID,
            })
        }
    }
    return edgesync.Batch{Reports: []*ctis.Report{r}, Complete: true}, s.nextCursor(), nil
}
```

## Prove it with the conformance kit

Every adapter must pass `pkg/edgesync/conformance`:

```go
func TestConformance(t *testing.T) {
    conformance.Run(t, acme.New(testConfig), conformance.Options{})
}
```

It checks:

- the manifest;
- valid CTIS;
- only the declared types;
- nothing internal and nothing outside the scope;
- references from the mapping helpers;
- the same assets on two pulls from the start;
- `Gone` entries;
- the cursor resumes;
- a passive run works.

The default scope uses the documentation names and ranges (`example.com`, `example.net`,
`192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`, `2001:db8::/32`). Feed your adapter
recorded answers from those, never real customer data.

## Ship it

Ship an adapter as its own container image or binary, signed with cosign, the same way the
[Tenable.sc connector](../sensors/connector-tenable.md) ships. The console has no page for external
scanning yet: the organization creates and approves the edge's link through the API
([Create the link](../sensors/external-scanning/index.md#create-the-link)).

{% endraw %}

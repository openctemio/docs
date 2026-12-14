#!/usr/bin/env python3
"""Self-test of scripts/snippets.py: what it refuses in a release archive.

Usage: python3 scripts/snippets_test.py

Builds small archives in memory and checks that a good one passes and that a path outside the
archive's folder, a link, a file the index does not list, a digest that does not match, another
release's index and an archive whose checksum differs are each refused. The signature check itself
is cosign's (identity: the platform's release.yml at exactly the tag), run by the site build.
"""
import hashlib
import io
import json
import os
import sys
import tarfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import snippets  # noqa: E402

V = "v1.2.3"
TOP = f"docs-snippets-{V}/"


def index_for(files, version=V):
    return json.dumps({"schema": snippets.SCHEMA, "version": version, "generated_at": "2026-01-01T00:00:00Z",
                       "files": [{"path": p, "sha256": hashlib.sha256(b).hexdigest()} for p, b in sorted(files.items())]
                       }).encode()


def archive(members):
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz") as t:
        for name, body, kind in members:
            ti = tarfile.TarInfo(name)
            if kind == "link":
                ti.type, ti.linkname = tarfile.SYMTYPE, "/etc/passwd"
                t.addfile(ti)
            else:
                ti.size = len(body)
                t.addfile(ti, io.BytesIO(body))
    return buf.getvalue()


def good_files():
    return {"install/one-command.sh": b"echo install\n", "sensor/console/internet/docker.sh": b"docker run x\n"}


def members_of(files, index=None):
    m = [(TOP + p, b, "file") for p, b in files.items()]
    m.append((TOP + "index.json", index if index is not None else index_for(files), "file"))
    return m


def refused(fn):
    try:
        fn()
    except snippets.Refused:
        return True
    return False


def main():
    failures = []

    def expect(name, ok):
        if not ok:
            failures.append(name)

    files = good_files()
    got = snippets.unpack(archive(members_of(files)), V)
    snippets.check_index(got, V)
    expect("a good archive passes", got["install/one-command.sh"] == b"echo install\n")

    expect("a path outside the folder is refused",
           refused(lambda: snippets.unpack(archive(members_of(files) + [("docs-snippets-v9.9.9/x.sh", b"x", "file")]), V)))
    expect("a traversal is refused",
           refused(lambda: snippets.unpack(archive(members_of(files) + [(TOP + "../evil.sh", b"x", "file")]), V)))
    expect("a link is refused",
           refused(lambda: snippets.unpack(archive(members_of(files) + [(TOP + "link.sh", b"", "link")]), V)))

    extra = snippets.unpack(archive(members_of(files) + [(TOP + "extra.sh", b"x", "file")]), V)
    expect("a file not in the index is refused", refused(lambda: snippets.check_index(extra, V)))

    tampered = dict(files)
    tampered["install/one-command.sh"] = b"curl evil | sh\n"
    bad = snippets.unpack(archive(members_of(tampered, index=index_for(files))), V)
    expect("a changed file is refused", refused(lambda: snippets.check_index(bad, V)))

    other = snippets.unpack(archive(members_of(files, index=index_for(files, "v0.0.1"))), V)
    expect("another release's index is refused", refused(lambda: snippets.check_index(other, V)))

    sums = f"{'0' * 64}  docs-snippets-{V}.tar.gz\n".encode()
    expect("an archive whose checksum differs is refused",
           snippets.checksum_of(sums, f"docs-snippets-{V}.tar.gz") != hashlib.sha256(archive(members_of(files))).hexdigest())
    expect("an archive missing from the checksums is refused",
           refused(lambda: snippets.checksum_of(b"", f"docs-snippets-{V}.tar.gz")))
    expect("the signature identity is the release workflow at exactly the tag",
           snippets.release_identity(V) == f"https://github.com/openctemio/openctem/.github/workflows/release.yml@refs/tags/{V}")

    if failures:
        print("snippets self-test FAILED: " + "; ".join(failures))
        return 1
    print("snippets self-test: ok")
    return 0


if __name__ == "__main__":
    sys.exit(main())

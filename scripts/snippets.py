#!/usr/bin/env python3
"""Include the commands of the release the site documents, never hand-written copies.

Usage:
  python3 scripts/snippets.py [--verify] [--offline] [ROOT]     the site build (after versions_manifest.py)
  python3 scripts/snippets.py --refresh --verify [ROOT]         update the committed copy from the release
  python3 scripts/snippets.py --import ARCHIVE --produced-by TEXT [ROOT]
                                                                update the committed copy from a local render

Every platform release attaches docs-snippets-vX.Y.Z.tar.gz: the commands of the console's Add sensor
dialog, the one-command install, the help of install.sh, setup.sh, bootstrap-admin and the sensor,
and the web console's English strings, rendered by the release's own code
(openctem server/docs/development/docs-snippets.md). The archive is listed in the release's
checksums-sha256.txt, whose keyless signature names the platform's Release workflow at that tag.

The build reads the platform release from _data/versions.yml, downloads that release's archive,
checksums and signature, and with --verify checks the signature (cosign, the identity of
release.yml at exactly that tag), the archive's SHA-256 and the digest of every file in its
index.json. Any failure stops the build: the published site stays as it was.

A release that has no archive yet (releases before the archive existed) uses the committed copy in
_snippets/ (its SOURCE.json says which release it was rendered for and how); the build log says so.
--offline uses the committed copy without network (local previews only; never in CI).

Writes (git-ignored):
  _includes/generated/snippets/<path>   each command, for {% include generated/snippets/<path> %}
                                        (wrapped in raw tags, so Liquid never reads the commands)
  _generated/snippets/                  the files as released (scripts/check_release_refs.py reads them)
  _data/snippets.yml                    version and source, for pages to print
"""
import hashlib
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.error
import urllib.request

ORG_REPO = "openctemio/openctem"
SCHEMA = "openctem.io/docs-snippets/v1"
ISSUER = "https://token.actions.githubusercontent.com"
SEMVER = re.compile(r"^v\d+\.\d+\.\d+$")
SAFE_PATH = re.compile(r"^[a-z0-9][a-z0-9._-]*(/[a-z0-9][a-z0-9._-]*)*$")
MAX_FILE = 4 << 20
MAX_TOTAL = 16 << 20
# Files kept as data only (never included in a page).
DATA_ONLY = {"index.json", "ui-strings-en.json", "LICENSE"}


class Refused(Exception):
    pass


def release_identity(version):
    return f"https://github.com/{ORG_REPO}/.github/workflows/release.yml@refs/tags/{version}"


def fetch(url, api=False):
    req = urllib.request.Request(url, headers={"User-Agent": "openctem-docs-build"})
    token = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")
    if api and token:
        req.add_header("Authorization", f"Bearer {token}")
        req.add_header("Accept", "application/vnd.github+json")
    with urllib.request.urlopen(req, timeout=120) as r:  # nosec: fixed https hosts
        return r.read()


def site_version(root):
    path = os.path.join(root, "_data", "versions.yml")
    try:
        with open(path, encoding="utf-8") as f:
            for line in f:
                m = re.match(r'^platform:\s*"?(v[0-9.]+)"?\s*$', line)
                if m:
                    return m.group(1)
    except OSError:
        pass
    raise SystemExit("snippets: no platform release in _data/versions.yml; run scripts/versions_manifest.py first")


def cosign_verify(blob, bundle, version):
    if shutil.which("cosign") is None:
        raise SystemExit("snippets: --verify needs cosign on PATH")
    with tempfile.TemporaryDirectory() as d:
        b, s = os.path.join(d, "checksums-sha256.txt"), os.path.join(d, "bundle.json")
        with open(b, "wb") as f:
            f.write(blob)
        with open(s, "wb") as f:
            f.write(bundle)
        p = subprocess.run(["cosign", "verify-blob", "--bundle", s, "--certificate-identity", release_identity(version),
                            "--certificate-oidc-issuer", ISSUER, b], capture_output=True, text=True)
    if p.returncode != 0:
        raise Refused(f"the signature of checksums-sha256.txt of {version} does not verify\n{p.stderr.strip()}")


def checksum_of(checksums, name):
    for line in checksums.decode("utf-8", "replace").splitlines():
        parts = line.split()
        if len(parts) == 2 and parts[1].lstrip("*") == name and re.fullmatch(r"[0-9a-f]{64}", parts[0]):
            return parts[0]
    raise Refused(f"{name} is not listed in checksums-sha256.txt")


def unpack(archive, version):
    """The archive's files as {path: bytes}: regular files under docs-snippets-<version>/ only."""
    top = f"docs-snippets-{version}/"
    files, total = {}, 0
    with tarfile.open(fileobj=io.BytesIO(archive), mode="r:gz") as t:
        for m in t.getmembers():
            name = m.name
            if m.isdir():
                continue
            if not m.isfile():
                raise Refused(f"archive member {name!r} is not a regular file")
            if not name.startswith(top):
                raise Refused(f"archive member {name!r} is outside {top}")
            rel = name[len(top):]
            if not SAFE_PATH.match(rel) and rel != "LICENSE":
                raise Refused(f"archive member {name!r} has an unexpected path")
            if m.size > MAX_FILE:
                raise Refused(f"archive member {name!r} is too large")
            total += m.size
            if total > MAX_TOTAL:
                raise Refused("archive is too large")
            files[rel] = t.extractfile(m).read()
    return files


def check_index(files, version):
    """index.json names this schema and version, and every file it lists has its digest."""
    try:
        idx = json.loads(files["index.json"])
    except (KeyError, ValueError) as e:
        raise Refused(f"no readable index.json: {e}")
    if idx.get("schema") != SCHEMA:
        raise Refused(f"index.json has schema {idx.get('schema')!r}, this build reads {SCHEMA}")
    if idx.get("version") != version:
        raise Refused(f"index.json is for {idx.get('version')!r}, not {version}")
    listed = set()
    for f in idx.get("files", []):
        p, want = f.get("path", ""), f.get("sha256", "")
        if p not in files:
            raise Refused(f"index.json lists {p!r}, which the archive lacks")
        if hashlib.sha256(files[p]).hexdigest() != want:
            raise Refused(f"{p}: digest does not match index.json")
        listed.add(p)
    extra = set(files) - listed - {"index.json", "LICENSE"}
    if extra:
        raise Refused(f"files not in index.json: {sorted(extra)}")
    return idx


def release_archive(version, verify):
    """The verified files of the release's archive, or None when the release has none."""
    rel = json.loads(fetch(f"https://api.github.com/repos/{ORG_REPO}/releases/tags/{version}", api=True))
    assets = {a["name"]: a["browser_download_url"] for a in rel.get("assets", [])}
    name = f"docs-snippets-{version}.tar.gz"
    if name not in assets:
        return None
    for need in ("checksums-sha256.txt", "checksums-sha256.txt.sigstore.json"):
        if need not in assets:
            raise Refused(f"{version} has {name} but no {need}")
    checksums = fetch(assets["checksums-sha256.txt"])
    if verify:
        cosign_verify(checksums, fetch(assets["checksums-sha256.txt.sigstore.json"]), version)
    archive = fetch(assets[name])
    if hashlib.sha256(archive).hexdigest() != checksum_of(checksums, name):
        raise Refused(f"{name}: SHA-256 does not match checksums-sha256.txt")
    files = unpack(archive, version)
    check_index(files, version)
    return files


def read_tree(d):
    files = {}
    for dirpath, _, names in os.walk(d):
        for n in names:
            p = os.path.join(dirpath, n)
            rel = os.path.relpath(p, d).replace(os.sep, "/")
            with open(p, "rb") as f:
                files[rel] = f.read()
    return files


def committed(root):
    """The committed copy and its SOURCE.json, checked against its own index."""
    d = os.path.join(root, "_snippets")
    if not os.path.isfile(os.path.join(d, "SOURCE.json")):
        raise SystemExit("snippets: no committed copy in _snippets/")
    files = read_tree(d)
    source = json.loads(files.pop("SOURCE.json"))
    files.pop("README.md", None)
    try:
        check_index(files, source["version"])
    except Refused as e:
        raise SystemExit(f"snippets: the committed copy in _snippets/ is damaged: {e}")
    return files, source


def write_tree(d, files):
    if os.path.isdir(d):
        shutil.rmtree(d)
    for rel, body in files.items():
        p = os.path.join(d, *rel.split("/"))
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "wb") as f:
            f.write(body)


def write_site(root, files, source):
    inc = {}
    for rel, body in files.items():
        if rel in DATA_ONLY:
            continue
        text = body.decode("utf-8")
        if "endraw" in text:
            raise SystemExit(f"snippets: {rel} contains 'endraw' and cannot be included verbatim")
        inc[rel] = ("{% raw %}" + text + "{% endraw %}").encode("utf-8")
    write_tree(os.path.join(root, "_includes", "generated", "snippets"), inc)
    write_tree(os.path.join(root, "_generated", "snippets"), files)
    os.makedirs(os.path.join(root, "_data"), exist_ok=True)
    with open(os.path.join(root, "_data", "snippets.yml"), "w", encoding="utf-8") as f:
        f.write("# Generated at build time by scripts/snippets.py; not committed.\n")
        f.write(f'version: "{source["version"]}"\n')
        f.write(f'source: "{source["source"]}"\n')


def save_committed(root, files, source):
    d = os.path.join(root, "_snippets")
    readme = b""
    if os.path.isfile(os.path.join(d, "README.md")):
        with open(os.path.join(d, "README.md"), "rb") as f:
            readme = f.read()
    out = dict(files)
    out["SOURCE.json"] = (json.dumps(source, indent=2) + "\n").encode()
    if readme:
        out["README.md"] = readme
    out.pop("LICENSE", None)
    write_tree(d, out)


def main(argv):
    flags = [a for a in argv[1:] if a.startswith("--")]
    args = [a for a in argv[1:] if not a.startswith("--")]
    verify = "--verify" in flags
    if "--import" in flags:
        i = argv.index("--import")
        archive_path = argv[i + 1]
        produced_by = argv[argv.index("--produced-by") + 1] if "--produced-by" in argv else ""
        if not produced_by:
            raise SystemExit("snippets: --import needs --produced-by TEXT (how the archive was made)")
        root = next((a for a in args if a not in (archive_path, produced_by)), ".")
        m = re.search(r"docs-snippets-(v\d+\.\d+\.\d+)\.tar\.gz$", archive_path)
        if not m:
            raise SystemExit("snippets: --import takes docs-snippets-vX.Y.Z.tar.gz")
        with open(archive_path, "rb") as f:
            files = unpack(f.read(), m.group(1))
        check_index(files, m.group(1))
        save_committed(root, files, {"version": m.group(1), "source": produced_by})
        print(f"snippets: _snippets/ now holds {m.group(1)} ({produced_by})")
        return 0
    root = args[0] if args else "."
    if "--offline" in flags:
        files, source = committed(root)
        print(f"snippets: OFFLINE build from _snippets/ ({source['version']}; never published)", file=sys.stderr)
        write_site(root, files, source)
        return 0
    version = site_version(root)
    if not SEMVER.match(version):
        raise SystemExit(f"snippets: platform release {version!r} is not vX.Y.Z")
    try:
        files = release_archive(version, verify)
    except Refused as e:
        raise SystemExit(f"snippets: {e}; nothing written")
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        raise SystemExit(f"snippets: cannot read release {version}: {e}; nothing written")
    if files is None:
        files, source = committed(root)
        print(f"snippets: release {version} has no docs-snippets archive; using the committed copy of "
              f"{source['version']} ({source['source']})", file=sys.stderr)
        if "--refresh" in flags:
            raise SystemExit(f"snippets: --refresh needs a release with the archive; {version} has none")
    else:
        source = {"version": version,
                  "source": f"docs-snippets-{version}.tar.gz of the release" + (", signature verified" if verify else "")}
        if "--refresh" in flags:
            if not verify:
                raise SystemExit("snippets: --refresh writes the committed copy only with --verify")
            save_committed(root, files, source)
            print(f"snippets: _snippets/ now holds {version}")
    write_site(root, files, source)
    n = sum(1 for p in files if p not in DATA_ONLY)
    print(f"snippets: {n} commands and help texts of {source['version']} from {source['source']}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

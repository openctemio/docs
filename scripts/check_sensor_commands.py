#!/usr/bin/env python3
"""Refuse hand-written sensor `docker run` commands: pages include the release's own.

Usage: python3 scripts/check_sensor_commands.py [ROOT]
       python3 scripts/check_sensor_commands.py --self-test

The console renders the command that installs a sensor from the release's templates, and every
release attaches the same commands (scripts/snippets.py writes them to
_includes/generated/snippets/). A copy written into a page by hand drifts from them: a missing
switch, a removed screen, a CA copied by hand. So a fenced code block in a page that runs the
sensor image (`docker run` and ghcr.io/openctemio/sensor) fails this check; include the generated
command instead:

    ```bash
    {% include generated/snippets/sensor/console/internet/docker.sh %}
    ```

A block that is not an install (a one-shot command on the sensor's volume, an edge-only command
the console does not render) may stay when the line just before its fence says why:

    <!-- docs-check: hand-written sensor command: one-shot outbox status on the stopped sensor's volume -->

A marked block may still not start the sensor daemon (`docker run -d` or `--restart`) unless the
reason names the console's commands as not covering it.
"""
import os
import re
import sys
import tempfile

SKIP_DIRS = {".git", "node_modules", "_site", "vendor", ".jekyll-cache", "_includes", "_snippets",
             "_generated", "releases", "testdata"}
IMAGE = re.compile(r"ghcr\.io/openctemio/sensor(?![\w-])")
DOCKER_RUN = re.compile(r"\bdocker\s+run\b")
DAEMON = re.compile(r"\bdocker\s+run\b[^\n]*?(\s-d\b|\s--detach\b)|--restart\b")
FENCE = re.compile(r"^\s*(```|~~~)")
MARKER = re.compile(r"<!--\s*docs-check:\s*hand-written sensor command:\s*(\S[^>]{18,}?)\s*-->")
NOT_COVERED = re.compile(r"not (rendered|covered) by the console", re.IGNORECASE)


def commands(lines):
    """The block's commands: lines joined at a trailing backslash."""
    out, cur = [], ""
    for line in lines:
        if line.rstrip().endswith("\\"):
            cur += line.rstrip()[:-1] + " "
            continue
        out.append(cur + line)
        cur = ""
    if cur:
        out.append(cur)
    return out


def check_text(path, text):
    errors = []
    lines = text.splitlines()
    in_fence, start, buf, reason = False, 0, [], None
    for i, line in enumerate(lines, 1):
        if FENCE.match(line):
            if not in_fence:
                in_fence, start, buf = True, i, []
                # The marker sits on the last non-blank line before the fence.
                j = i - 2
                while j >= 0 and not lines[j].strip():
                    j -= 1
                m = MARKER.search(lines[j]) if j >= 0 else None
                reason = m.group(1) if m else None
                continue
            in_fence = False
            body = "\n".join(c for c in commands(buf) if DOCKER_RUN.search(c) and IMAGE.search(c))
            if body:
                if reason is None:
                    errors.append(f"{path}:{start}: hand-written sensor docker run; include the release's command "
                                  "({% include generated/snippets/sensor/... %}) or mark a non-install command "
                                  "with <!-- docs-check: hand-written sensor command: <reason> -->")
                elif DAEMON.search(body) and not NOT_COVERED.search(reason):
                    errors.append(f"{path}:{start}: a hand-written block that starts the sensor daemon; include the "
                                  "release's command (a reason may keep it only when the console does not render it: "
                                  "say 'not rendered by the console')")
            continue
        if in_fence:
            buf.append(line)
    return errors


def scan(root):
    errors, count = [], 0
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for name in filenames:
            if name.endswith(".md"):
                count += 1
                p = os.path.join(dirpath, name)
                with open(p, encoding="utf-8") as f:
                    errors += check_text(os.path.relpath(p, root), f.read())
    return errors, count


FIXTURE_BAD = """# Page

```bash
docker run -d --name s --restart unless-stopped \\
  -e SENSOR_API_URL=https://openctem.example.com \\
  ghcr.io/openctemio/sensor:v1.2.3
```

<!-- docs-check: hand-written sensor command: too short -->
```bash
docker run --rm ghcr.io/openctemio/sensor:v1.2.3 -content-status
```

<!-- docs-check: hand-written sensor command: an example of a one-shot command on the volume -->

```bash
docker run -d --restart unless-stopped ghcr.io/openctemio/sensor:v1.2.3
```
"""

FIXTURE_GOOD = """# Page

```bash
{% include generated/snippets/sensor/console/internet/docker.sh %}
```

<!-- docs-check: hand-written sensor command: one-shot outbox status on the stopped sensor's volume -->
```bash
docker run --rm -v data:/var/lib/openctem ghcr.io/openctemio/sensor:v1.2.3 -outbox-status
```

<!-- docs-check: hand-written sensor command: the edge's daemon, not rendered by the console -->
```bash
docker run -d --name edge --restart unless-stopped ghcr.io/openctemio/sensor:v1.2.3 edge run
```

```bash
docker run --rm ghcr.io/openctemio/connector-tenable:v1.0.0
docker pull ghcr.io/openctemio/sensor:v1.2.3
```

```bash
docker run --rm ghcr.io/openctemio/sensor-outbox:v1.2.3 init
```
"""


def self_test():
    bad = check_text("bad.md", FIXTURE_BAD)
    good = check_text("good.md", FIXTURE_GOOD)
    ok = True
    if [e.split(":")[1] for e in bad] != ["3", "10", "16"]:
        print("self-test: the bad fixture must fail on lines 3 (no marker), 10 (reason too short) and 16 "
              f"(a daemon under a one-shot reason); got {bad}")
        ok = False
    if good:
        print(f"self-test: the good fixture must pass; got {good}")
        ok = False
    with tempfile.TemporaryDirectory() as d:
        os.makedirs(os.path.join(d, "_includes", "generated"))
        with open(os.path.join(d, "_includes", "generated", "x.md"), "w") as f:
            f.write(FIXTURE_BAD)
        with open(os.path.join(d, "page.md"), "w") as f:
            f.write(FIXTURE_GOOD)
        errs, n = scan(d)
        if errs or n != 1:
            print(f"self-test: includes are skipped and pages scanned; got {errs}, {n} files")
            ok = False
    print("check-sensor-commands self-test:", "ok" if ok else "FAILED")
    return 0 if ok else 1


def main(argv):
    if "--self-test" in argv:
        return self_test()
    args = [a for a in argv[1:] if not a.startswith("--")]
    root = args[0] if args else "."
    errors, count = scan(root)
    for e in errors:
        print(e)
    print(f"check-sensor-commands: {count} files, {len(errors)} hand-written sensor commands")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

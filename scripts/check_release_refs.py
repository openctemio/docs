#!/usr/bin/env python3
"""Check what the first-day pages write by hand against the release they document.

Usage: python3 scripts/check_release_refs.py [ROOT]
       python3 scripts/check_release_refs.py --release DIR --env FILE [ROOT]
       python3 scripts/check_release_refs.py --self-test

Commands are included from the release (scripts/snippets.py); labels, flags and variable names in
the prose are still written by hand, and a screen, an option or a setting that a release removes
leaves them stale. On the pages in PAGES this fails when:

  - a **bold** UI label in a numbered step or in a menu path (**A > B**) is not a text of the
    release's web console (ui-strings-en.json of the docs-snippets archive; a text with a
    placeholder, such as "Approve into {name}", matches what is written before it);
  - a flag given to install.sh, setup.sh, bootstrap-admin or the sensor (in a code block or an
    inline code span that runs it) is not in that tool's help text of the release (help/*.txt);
  - a variable on the release's "Retired and removed names" list (the generated settings reference)
    is named on a line that does not say it is retired, removed, renamed or old.

On every page under WIDE (the guides for the console) this also fails when:

  - a **bold** menu path that starts at a console menu (**Scoping > Scope > Letters**,
    **Organization settings › Scanning**) has a part that is not a text of the release's web console;
  - a **bold** label differs from a text of the web console only in upper and lower case
    (**Create Channel** for "Create channel").

The release's files come from _generated/snippets/ (scripts/snippets.py) and
_includes/generated/env-reference.md (scripts/env_reference.py), so run both first. Labels that
come from server data rather than the web console (starter workflow names, for example) are listed
with a reason in scripts/release_refs_allow.txt.

--self-test runs the check on scripts/testdata/release-refs/ (a page with a removed label, a removed
flag and a removed variable) and fails unless exactly those three are reported.
"""
import json
import os
import re
import sys

PAGES = [
    "quickstart.md",
    "install/docker-compose.md",
    "install/first-admin.md",
    "sensors/index.md",
    "sensors/pairing.md",
    "sensors/deploy-docker.md",
    "sensors/run-the-sensor.md",
]
# Folders whose pages are checked for menu paths and for the case of labels.
WIDE = ("user-guide", "console", "scanning", "sensors", "pentest", "security", "how-it-works")
# Pages that quote the menus and labels of another product (Jira) in their own words.
OTHER_PRODUCT = {"user-guide/connect-jira.md", "how-it-works/remediation/ticket-sync.md"}
ROOTS = {"Scoping", "Discovery", "Prioritization", "Validation", "Mobilization", "Insights", "Settings", "Organization settings",
         "Account settings"}
SEP = re.compile(r"\s+[>\u203a]\s+")
HELP = {"install.sh": "install.txt", "setup.sh": "setup.txt", "bootstrap-admin": "bootstrap-admin.txt",
        "sensor": "sensor.txt"}
FENCE = re.compile(r"^\s*(```|~~~)")
BOLD = re.compile(r"\*\*([^*]+?)\*\*")
STEP = re.compile(r"^\s*(\d+\.|[-*])\s")
NUMBERED = re.compile(r"^\s*\d+\.\s")
CODE_SPAN = re.compile(r"`([^`]+)`")
FLAG = re.compile(r"(?<![\w-])(--?[a-z][a-z0-9-]*)")
HELP_FLAG = re.compile(r"(?<![\w-])(--?[a-z][a-z0-9-]*)")
RETIRED_WORDS = re.compile(r"(?i)\b(retired|removed|rename|renamed|old|no longer|refuses to start|gone)\b")
# Words that a bold run uses for emphasis, not as a label.
NOT_LABEL = re.compile(r"(?i)^(not|never|only|must|warning|note|important|yes|no|and|or|optional|new)$")


def load_strings(release):
    with open(os.path.join(release, "ui-strings-en.json"), encoding="utf-8") as f:
        strings = json.load(f)["strings"]
    exact = set(strings)
    prefixes = set()
    for s in strings:
        if "{" in s:
            head = s.split("{", 1)[0].strip()
            if len(head) >= 3:
                prefixes.add(head)
    return exact, prefixes


def load_help(release):
    out = {}
    for tool, name in HELP.items():
        p = os.path.join(release, "help", name)
        if os.path.isfile(p):
            with open(p, encoding="utf-8") as f:
                out[tool] = set(HELP_FLAG.findall(f.read()))
    return out


def load_removed(env_file):
    removed = set()
    if not os.path.isfile(env_file):
        return removed
    with open(env_file, encoding="utf-8") as f:
        text = f.read()
    i = text.find("## Retired and removed names")
    if i < 0:
        return removed
    for m in re.finditer(r"^\|\s*`([A-Z][A-Z0-9_]+)`", text[i:], re.MULTILINE):
        removed.add(m.group(1))
    return removed


def load_allow(path):
    allow = set()
    if os.path.isfile(path):
        with open(path, encoding="utf-8") as f:
            for line in f:
                line = line.rstrip("\n")
                if not line.strip() or line.startswith("#"):
                    continue
                label, sep, reason = line.partition("\t")
                if not sep or len(reason.strip()) < 10:
                    raise SystemExit(f"release-refs: {path}: '{label}' needs a tab and a reason")
                allow.add(label)
    return allow


def label_ok(label, exact, prefixes, allow):
    label = label.strip().rstrip(":").strip()
    if label in exact:
        return True
    label = label.replace("...", "\u2026")
    if not label or label in allow or label in exact:
        return True
    if any(label == p or label.startswith(p + " ") for p in prefixes):
        return True
    # A label quoted with its trailing punctuation in the sentence.
    return label.rstrip(".,;") in exact


def candidate_labels(line):
    """Bold runs that name UI: in a numbered step, or in a menu path."""
    out = []
    path_line = " > " in line
    if not (NUMBERED.match(line) or path_line):
        return out
    for m in BOLD.finditer(line):
        text = m.group(1).strip()
        if "`" in text or NOT_LABEL.match(text):
            continue
        parts = [p.strip() for p in text.split(" > ")] if " > " in text else [text]
        out.extend(p for p in parts if p)
    return out


def tool_of(tokens):
    """The tool a command runs and the index of its first argument."""
    for i, t in enumerate(tokens):
        base = t.rsplit("/", 1)[-1]
        if base in ("install.sh", "setup.sh"):
            return base, i + 1
        if base == "bootstrap-admin":
            return "bootstrap-admin", i + 1
        if base == "openctemio-sensor" or (re.match(r"^ghcr\.io/openctemio/sensor:", t)
                                           and "run" in tokens[:i] and "docker" in tokens[:i]):
            return "sensor", i + 1
    return None, 0


def command_flags(cmd):
    tokens = re.sub(r"\{\{.*?\}\}", "LIQUID", cmd).split()
    tool, i = tool_of(tokens)
    if tool is None:
        return None, []
    args = tokens[i:]
    # A subcommand (bootstrap-admin invite, openctemio-sensor pair) has flags of its own.
    if args and re.match(r"^[a-z][a-z-]*$", args[0]):
        return None, []
    flags = []
    for a in args:
        if a in ("|", "&&", ";", "||", ">", "2>&1") or a.startswith("#"):
            break
        m = FLAG.match(a.split("=", 1)[0])
        if m and m.group(1) == a.split("=", 1)[0]:
            flags.append(m.group(1))
    return tool, flags


def check_page(path, rel, strings, helps, removed, allow):
    exact, prefixes = strings
    errors = []
    with open(path, encoding="utf-8") as f:
        lines = f.read().splitlines()
    in_fence, block, block_start = False, [], 0
    for n, line in enumerate(lines, 1):
        if FENCE.match(line):
            if in_fence:
                cur, cur_line = "", 0
                for off, b in enumerate(block, 1):
                    if not cur:
                        cur_line = block_start + off
                    if b.rstrip().endswith("\\"):
                        cur += b.rstrip()[:-1] + " "
                        continue
                    errors += flag_errors(rel, cur_line, cur + b, helps)
                    errors += var_errors(rel, block_start + off, b, removed)
                    cur = ""
            in_fence, block, block_start = not in_fence, [], n
            continue
        if in_fence:
            block.append("" if "{% include" in line else line)
            continue
        for label in candidate_labels(line):
            if not label_ok(label, exact, prefixes, allow):
                errors.append(f"{rel}:{n}: label **{label}** is not a text of the release's web console")
        for span in CODE_SPAN.findall(line):
            errors += flag_errors(rel, n, span, helps)
        errors += var_errors(rel, n, line, removed)
    return errors


def check_wide(path, rel, strings, by_lower, allow):
    """Menu paths, and labels that differ from the console's only in case."""
    exact, prefixes = strings
    with open(path, encoding="utf-8") as f:
        text = f.read()
    # Blank the code blocks, keep the line numbers.
    text = re.sub(r"^(\s*)(```|~~~).*?^\s*\2\s*$", lambda m: "\n" * m.group(0).count("\n"), text,
                  flags=re.MULTILINE | re.DOTALL)
    errors = []
    if rel in OTHER_PRODUCT:
        return errors
    for m in BOLD.finditer(text):
        run = re.sub(r"\s+", " ", m.group(1)).strip()
        if "`" in run or "](" in run:
            continue
        n = text.count("\n", 0, m.start()) + 1
        parts = SEP.split(run)
        if len(parts) > 1 and parts[0] in ROOTS:
            for p in parts[1:]:
                if not label_ok(p, exact, prefixes, allow):
                    errors.append(f"{rel}:{n}: menu path **{run}**: '{p}' is not a text of the release's web console")
            continue
        if len(parts) > 1 or not run[:1].isupper() or run.isupper():
            continue
        label = run.rstrip(":").rstrip(".,;")
        if label in allow or label in exact or label.replace("...", "\u2026") in exact:
            continue
        near = sorted(t for t in by_lower.get(label.lower(), ()) if t[:1] == label[:1])
        if near:
            errors.append(f"{rel}:{n}: label **{label}** is written '{near[0]}' in the release's web console")
    return errors


def wide_pages(root):
    out = []
    for d in WIDE:
        for dirpath, _, names in os.walk(os.path.join(root, d)):
            out += [os.path.relpath(os.path.join(dirpath, x), root) for x in names if x.endswith(".md")]
    return sorted(out)


def flag_errors(rel, n, cmd, helps):
    tool, flags = command_flags(cmd)
    if tool is None or tool not in helps:
        return []
    return [f"{rel}:{n}: {tool} has no flag {f} in this release's help" for f in flags
            if f not in helps[tool] and f not in ("-h", "-help", "--help")]


def var_errors(rel, n, text, removed):
    out = []
    for line in text.splitlines():
        if RETIRED_WORDS.search(line):
            continue
        for v in sorted(removed):
            if re.search(r"(?<![A-Z0-9_])" + re.escape(v) + r"(?![A-Z0-9_])", line):
                out.append(f"{rel}:{n}: {v} is a retired setting in this release")
    return out


def run(root, release, env_file, pages, allow_file):
    if not os.path.isfile(os.path.join(release, "ui-strings-en.json")):
        raise SystemExit(f"release-refs: no ui-strings-en.json in {release}; run scripts/snippets.py first")
    strings = load_strings(release)
    helps = load_help(release)
    removed = load_removed(env_file)
    allow = load_allow(allow_file)
    errors = []
    for rel in pages:
        p = os.path.join(root, rel)
        if os.path.isfile(p):
            errors += check_page(p, rel, strings, helps, removed, allow)
    by_lower = {}
    for t in strings[0]:
        by_lower.setdefault(t.lower(), set()).add(t)
    for rel in wide_pages(root):
        errors += check_wide(os.path.join(root, rel), rel, strings, by_lower, allow)
    return errors, helps, removed


def self_test():
    here = os.path.dirname(os.path.abspath(__file__))
    fx = os.path.join(here, "testdata", "release-refs")
    errors, _, _ = run(fx, os.path.join(fx, "release"), os.path.join(fx, "env-reference.md"), ["page.md"],
                       os.path.join(fx, "allow.txt"))
    want = [
        "page.md:7: label **Pair a sensor that shows a code** is not a text of the release's web console",
        "page.md:10: install.sh has no flag --recovery-kit-out in this release's help",
        "page.md:17: SENSOR_MIN_VERSION is a retired setting in this release",
        "user-guide/wide.md:3: menu path **Discovery > Decisions**: 'Decisions' is not a text of the release's web console",
        "user-guide/wide.md:4: label **Add Sensor** is written 'Add sensor' in the release's web console",
    ]
    if errors != want:
        print("release-refs self-test FAILED:\n  got:  " + "\n        ".join(errors) + "\n  want: " + "\n        ".join(want))
        return 1
    print("release-refs self-test: ok (a removed label, flag, variable and menu, and a wrong case, are reported, nothing else)")
    return 0


def main(argv):
    if "--self-test" in argv:
        return self_test()
    args = [a for a in argv[1:] if not a.startswith("--")]
    opt = {}
    for k in ("--release", "--env"):
        if k in argv:
            v = argv[argv.index(k) + 1]
            opt[k] = v
            args.remove(v)
    root = args[0] if args else "."
    release = opt.get("--release", os.path.join(root, "_generated", "snippets"))
    env_file = opt.get("--env", os.path.join(root, "_includes", "generated", "env-reference.md"))
    errors, helps, removed = run(root, release, env_file, PAGES, os.path.join(root, "scripts", "release_refs_allow.txt"))
    for e in errors:
        print(e)
    print(f"release-refs: {len(PAGES)} pages; help of {', '.join(sorted(helps)) or 'no tool'}; "
          f"{len(removed)} retired names; {len(errors)} problems")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

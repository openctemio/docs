#!/usr/bin/env python3
"""Documentation checks: broken relative links, non-English text, private addresses.

Usage: python3 scripts/docs_check.py [ROOT ...]

Scans every *.md file under each ROOT (default: the current directory) and fails when:
  - a relative link or image points to a file or directory that does not exist,
    or to a heading anchor that does not exist in the target Markdown file;
  - a table is followed directly by a line of text (kramdown then renders the
    whole table as a paragraph of raw pipes: end every table with a blank line);
  - a table cell has a code span with an escaped pipe (kramdown prints the
    backslash; a pipe inside a code span needs no escape);
  - a <placeholder> outside a code span (kramdown emits it as an HTML tag and the
    text disappears; write &lt;placeholder&gt; or use a code span);
  - the text contains Vietnamese letters (documentation is English only);
  - the text contains a private IPv4 host address in 192.168.0.0/16 or 172.16.0.0/12,
    or an internal host name. 10.0.0.0/8 stays allowed because design documents use
    it to explain private-range handling (NAT, scan zones); network ranges in CIDR
    notation are allowed too.
    Use example.com and the documentation ranges 192.0.2.0/24, 198.51.100.0/24,
    203.0.113.0/24 and 2001:db8::/32 instead.

A line that genuinely needs a private address (for example a page that explains how
private ranges are handled) can carry the marker `docs-check: allow-private` in an HTML
comment on the same line.
"""
import os
import re
import sys

SKIP_DIRS = {".git", "node_modules", "_site", "vendor", ".jekyll-cache", "changelog.d", "testdata", "generated", "releases"}
SKIP_FILES = {"CHANGELOG.md"}

VIETNAMESE = re.compile(r"[ăđơưĂĐƠƯẠ-ỹ]")
PRIVATE_IP = re.compile(
    r"(?<![\d.])(192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(?![\d.]|/\d)"
)
INTERNAL_HOSTS = re.compile(r"manhnv\.com|\.internal\.openctem", re.IGNORECASE)
# The language's own name is allowed (for example in a list of console languages).
LANGUAGE_NAMES = re.compile("Tiếng Việt")
ALLOW_PRIVATE = "docs-check: allow-private"

LINK = re.compile(r"!?\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+\"[^\"]*\")?\s*\)")
REF_DEF = re.compile(r"^\s*\[[^\]]+\]:\s*(\S+)", re.MULTILINE)
SPLIT_LINK = re.compile(r"^[^\[`]*\]\((?!\s)[^)\s]+\)")
CODE_SPAN = re.compile(r"`[^`]*`")
FENCE = re.compile(r"^\s*(```|~~~)")
LIQUID = re.compile(r"\{%.*?%\}|\{\{.*?\}\}")
RAW_TAG = re.compile(r"</?([A-Za-z][\w.-]*)(?![\w.-]|:)[^<>`]*>")
HTML_TAGS = set("""a abbr b blockquote br button caption code col colgroup dd del details div dl dt em
figcaption figure h1 h2 h3 h4 h5 h6 hr i iframe img input ins kbd label li mark nav ol option p path
picture pre q s script section select small source span strong style sub summary sup svg table tbody
td tfoot th thead tr u ul video""".split())


def slugify(heading):
    """GitHub/kramdown-style anchor for a heading."""
    text = re.sub(r"<[^>]+>", "", heading).strip().lower()
    # Underscores inside a code span are text (kramdown keeps them in the id);
    # elsewhere `*`, `_` and `~` are emphasis markers and drop out.
    text = re.sub(r"`([^`]*)`", lambda m: m.group(1).replace("_", "\0"), text)
    text = re.sub(r"[`*_~]", "", text).replace("\0", "_")
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"[^\w\- ]", "", text)
    return text.replace(" ", "-")


INCLUDE = re.compile(r"^\{%-?\s*include\s+(generated/[\w./-]+)\s*-?%\}\s*$")


def expand_includes(path, lines):
    """Inline `{% include generated/... %}` (files the site build writes) so their headings
    count as anchors of the including page. A generated file that is missing (not built in
    this checkout) adds nothing; the Jekyll build checks those anchors."""
    root = os.path.dirname(os.path.abspath(__file__))
    out = []
    for line in lines:
        m = INCLUDE.match(line)
        if m:
            inc = os.path.join(root, "..", "_includes", m.group(1))
            if os.path.isfile(inc):
                with open(inc, encoding="utf-8") as fh:
                    out.extend(fh.read().splitlines(keepends=True))
            else:
                out.append("<!-- generated include missing: anchors unchecked -->\n")
                MISSING_INCLUDES.add(path)
            continue
        out.append(line)
    return out


MISSING_INCLUDES = set()


def anchors_of(path, cache={}):
    if path not in cache:
        found = set()
        seen = {}
        in_fence = False
        try:
            with open(path, encoding="utf-8") as fh:
                for line in expand_includes(path, fh.read().splitlines(keepends=True)):
                    if FENCE.match(line):
                        in_fence = not in_fence
                        continue
                    if in_fence:
                        continue
                    m = re.match(r"^#{1,6}\s+(.*?)\s*#*\s*$", line)
                    if m:
                        slug = slugify(m.group(1))
                        n = seen.get(slug, 0)
                        seen[slug] = n + 1
                        found.add(slug if n == 0 else f"{slug}-{n}")
                    for a in re.findall(r"""(?:id|name)=["']([^"']+)["']""", line):
                        found.add(a)
                    for a in re.findall(r"\{:\s*#([\w-]+)\s*\}", line):
                        found.add(a)
        except OSError:
            pass
        cache[path] = found
    return cache[path]


def outside_comments(line, in_comment):
    """The text of line outside Markdown comments, and whether a comment is still open after it."""
    out = []
    pos = 0
    while pos < len(line):
        if in_comment:
            end = line.find("-->", pos)
            if end < 0:
                return "".join(out), True
            pos, in_comment = end + 3, False
        else:
            start = line.find("<!--", pos)
            if start < 0:
                out.append(line[pos:])
                break
            out.append(line[pos:start])
            pos, in_comment = start + 4, True
    return "".join(out), in_comment


def raw_tags(line, in_code_span):
    """Names of <word> placeholders outside code spans that kramdown would emit as HTML."""
    found = []
    for i, part in enumerate(re.split(r"`+", line)):
        if (i % 2 == 1) != in_code_span:
            continue
        part = LIQUID.sub("", part)
        for m in RAW_TAG.finditer(part):
            if m.group(1).lower() not in HTML_TAGS:
                found.append(m.group(1))
    return found


def resolve(src, target):
    base = os.path.dirname(src)
    path = os.path.normpath(os.path.join(base, target))
    candidates = [path]
    if target.endswith("/") or os.path.isdir(path):
        candidates += [os.path.join(path, "index.md"), os.path.join(path, "README.md")]
    if not os.path.splitext(path)[1]:
        candidates += [path + ".md", path + ".html"]
    for c in candidates:
        if os.path.isfile(c):
            return c
    if os.path.isdir(path):
        return path
    return None


def check_file(path, errors):
    with open(path, encoding="utf-8") as fh:
        text = fh.read()
    in_fence = False
    in_code_span = False
    in_comment = False
    prev = ""
    for lineno, line in enumerate(text.splitlines(), 1):
        if (not in_fence and prev.lstrip().startswith("|") and line.strip()
                and not line.lstrip().startswith(("|", "{:", "{%"))):
            errors.append(f"{path}:{lineno}: a table must end with a blank line (it renders as raw text)")
        prev = line
        if not in_fence and line.lstrip().startswith("|") and any("\\|" in c for c in CODE_SPAN.findall(line)):
            errors.append(f"{path}:{lineno}: escaped pipe in a code span prints the backslash (write | without the backslash)")
        if VIETNAMESE.search(LANGUAGE_NAMES.sub("", line)):
            errors.append(f"{path}:{lineno}: non-English (Vietnamese) text")
        if ALLOW_PRIVATE not in line:
            m = PRIVATE_IP.search(line)
            if m:
                errors.append(f"{path}:{lineno}: private IP address {m.group(1)} (use 192.0.2.0/24, 198.51.100.0/24 or 203.0.113.0/24)")
            m = INTERNAL_HOSTS.search(line)
            if m:
                errors.append(f"{path}:{lineno}: internal host name {m.group(0)}")
        if FENCE.match(line):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        visible, in_comment = outside_comments(line, in_comment)
        for tag in raw_tags(visible, in_code_span):
            errors.append(f"{path}:{lineno}: raw <{tag}> in text is read as an HTML tag and hides the text"
                          f" (write &lt;{tag}&gt; or put it in a code span)")
        in_code_span = (line.count("`") % 2 == 1) != in_code_span if line.strip() else False
        if SPLIT_LINK.search(line):
            errors.append(f"{path}:{lineno}: link text spans lines (keep [text](target) on one line)")
        targets = [m.group(1) for m in LINK.finditer(line)]
        targets += [m.group(1) for m in REF_DEF.finditer(line)]
        for target in targets:
            if re.match(r"^[a-z][a-z0-9+.-]*:", target, re.IGNORECASE) or target.startswith("//"):
                continue  # absolute URL, mailto:, etc.
            if "{{" in target or "{%" in target:
                continue  # Liquid
            file_part, _, anchor = target.partition("#")
            if target.startswith("/"):
                continue  # site-absolute permalink; checked by the Jekyll build
            dest = path if not file_part else resolve(path, file_part)
            if dest is None:
                errors.append(f"{path}:{lineno}: broken link {target}")
                continue
            if anchor and dest.endswith(".md") and anchor not in anchors_of(dest) and dest not in MISSING_INCLUDES:
                errors.append(f"{path}:{lineno}: missing anchor #{anchor} in {os.path.relpath(dest)}")


def main(roots):
    errors = []
    count = 0
    for root in roots or ["."]:
        for dirpath, dirnames, filenames in os.walk(root):
            dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
            for name in filenames:
                if name.endswith(".md") and name not in SKIP_FILES:
                    count += 1
                    check_file(os.path.join(dirpath, name), errors)
    for e in errors:
        print(e)
    print(f"docs-check: {count} files, {len(errors)} problems")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

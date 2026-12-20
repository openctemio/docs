#!/usr/bin/env python3
"""Make the generated authorization pages read well on the public site.

Usage: python3 scripts/authz_clean.py DIR

The pages under identity/authorization/ are generated from the API source
(scripts/regen-authz-reference.sh). The source's route notes carry engineering
cross-references such as "(RFC-022)" or "(research/233 D4)" that mean nothing to
a reader, and placeholders such as "Product: <name>" that kramdown would emit as
an HTML tag, hiding the text. This removes the cross-references and escapes the
placeholders outside code spans. Running it twice changes nothing.
"""
import os
import re
import sys

# "(RFC-022)", "(RFC-042 F10)", "(research 217 D25)", "(research/233 D4)", "(RFC-022; research/9)"
XREF = re.compile(r"\s*\((?:RFC-\d+|research[ /]\w+)[^()]*\)")
# "(..., RFC-022)", "(RFC 8414, RFC-062)", "(...; research/9 D2)"
XREF_TAIL = re.compile(r"[,;]\s*(?:RFC-\d+|research[ /]\w+|D\d+)(?:\s+[A-Z]+-?\d+)?(?=\s*[);,|])")
XREF_HEAD = re.compile(r"(?<=\()(?:RFC-\d+|research[ /]\w+)(?:\s+[A-Z]+-?\d+)?[,;]\s*")
TAG = re.compile(r"<(/?[A-Za-z][\w.-]*(?![\w.-]|:)[^<>`]*)>")
HTML = {"a", "br", "code", "em", "strong", "span", "sup", "sub", "kbd", "details", "summary"}


def clean_line(line):
    parts = re.split(r"(`[^`]*`)", line)
    for i in range(0, len(parts), 2):
        text = XREF_HEAD.sub("", XREF_TAIL.sub("", XREF.sub("", parts[i])))
        parts[i] = TAG.sub(lambda m: m.group(0) if m.group(1).split()[0].strip("/").lower() in HTML
                           else "&lt;" + m.group(1) + "&gt;", text)
    return "".join(parts)


def main(argv):
    root = argv[1] if len(argv) > 1 else "identity/authorization"
    changed = 0
    for dirpath, _, names in os.walk(root):
        for name in names:
            if not name.endswith(".md"):
                continue
            path = os.path.join(dirpath, name)
            with open(path, encoding="utf-8") as f:
                lines = f.readlines()
            fence = False
            out = []
            for line in lines:
                if line.lstrip().startswith(("```", "~~~")):
                    fence = not fence
                out.append(line if fence or line.lstrip().startswith(("<!--", "---")) else clean_line(line))
            if out != lines:
                changed += 1
                with open(path, "w", encoding="utf-8") as f:
                    f.writelines(out)
    print(f"authz_clean: {changed} pages changed")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

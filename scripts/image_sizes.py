#!/usr/bin/env python3
"""Give every picture its width and height at build time.

Usage: python3 scripts/image_sizes.py [ROOT]
       python3 scripts/image_sizes.py --self-test

Nothing this script writes is committed: it runs in the build, on the checkout,
right before Jekyll. A picture without a size takes no room until it is loaded,
so the text below it jumps. This reads the size from the file itself and adds
it to the picture's line, `{: width="..." height="..." }`. The theme keeps
`max-width: 100%; height: auto`, so only the shape matters. A width set by hand
stays and the height follows it. Fails when a page names a picture that is not
there.
"""
import re
import struct
import sys
from pathlib import Path

IMAGE = re.compile(
    r"(?P<head>\]\((?:\{\{ *site\.baseurl *\}\})?(?P<path>/assets/[^)\s]+\.png)\))(?P<attrs>\{:[^}\n]*\})?"
)
FENCE = re.compile(r"^ {0,3}(?:>\s*)?(```+|~~~+)")
PNG = b"\x89PNG\r\n\x1a\n"


def png_size(data: bytes) -> tuple[int, int]:
    if data[:8] != PNG or data[12:16] != b"IHDR":
        raise ValueError("not a PNG file")
    return struct.unpack(">II", data[16:24])


def with_size(match: re.Match, size) -> str:
    width, height = size(match["path"])
    attrs = (match["attrs"] or "{: }")[2:-1].strip()
    if "height=" in attrs:
        return match[0]
    own = re.search(r'width="(\d+)"', attrs)
    if own:
        height = round(height * int(own[1]) / width)
    else:
        attrs = f'{attrs} width="{width}"'.strip()
    return f'{match["head"]}{{: {attrs} height="{height}" }}'


def rewrite(text: str, size) -> tuple[str, int]:
    out, count, fence = [], 0, None
    for line in text.splitlines(keepends=True):
        mark = FENCE.match(line)
        if mark and (fence is None or mark[1].startswith(fence)):
            fence = mark[1] if fence is None else None
        elif fence is None:
            line, n = IMAGE.subn(lambda m: with_size(m, size), line)
            count += n
        out.append(line)
    return "".join(out), count


def main(root: Path) -> int:
    sizes, missing, total = {}, [], 0

    def size(path: str) -> tuple[int, int]:
        if path not in sizes:
            sizes[path] = png_size((root / path.lstrip("/")).read_bytes()[:24])
        return sizes[path]

    for page in sorted(root.rglob("*.md")):
        if {".git", "_site", "node_modules"} & set(page.relative_to(root).parts):
            continue
        text = page.read_text(encoding="utf-8")
        try:
            new, count = rewrite(text, size)
        except (OSError, ValueError) as error:
            missing.append(f"{page.relative_to(root)}: {error}")
            continue
        total += count
        if new != text:
            page.write_text(new, encoding="utf-8")
    for line in missing:
        print(f"image_sizes: {line}", file=sys.stderr)
    print(f"image_sizes: {total} pictures of {len(sizes)} files have a size, {len(missing)} problems")
    return 1 if missing else 0


def self_test() -> int:
    def size(_path):
        return (2000, 1000)

    pre = "![a [b] {c}]({{ site.baseurl }}/assets/images/x.png)"
    cases = [
        (pre, pre + '{: width="2000" height="1000" }'),
        ("![a](/assets/images/x.png) text", '![a](/assets/images/x.png){: width="2000" height="1000" } text'),
        (pre + '{: width="390" }', pre + '{: width="390" height="195" }'),
        (pre + '{: .wide }', pre + '{: .wide width="2000" height="1000" }'),
        (pre + '{: width="1" height="2" }', pre + '{: width="1" height="2" }'),
        ("```\n" + pre + "\n```\n", "```\n" + pre + "\n```\n"),
        ("![a](https://example.com/x.png)", "![a](https://example.com/x.png)"),
    ]
    for given, want in cases:
        got, _ = rewrite(given, size)
        assert got == want, f"{given!r}\n got {got!r}\nwant {want!r}"
        assert rewrite(got, size)[0] == got, "a second run changes nothing"
    assert png_size(PNG + b"\x00\x00\x00\x0dIHDR" + struct.pack(">II", 7, 9)) == (7, 9)
    try:
        png_size(b"GIF89a" + b"\x00" * 20)
    except ValueError:
        pass
    else:
        raise AssertionError("a file that is not a PNG is refused")
    print("image_sizes: self-test ok")
    return 0


if __name__ == "__main__":
    args = sys.argv[1:]
    sys.exit(self_test() if "--self-test" in args else main(Path(args[0] if args else ".")))

# Committed docs snippets (fallback)

The pages include the commands of the release they document
(`{% include generated/snippets/... %}`), never hand-written copies. At build time
`scripts/snippets.py --verify` downloads `docs-snippets-vX.Y.Z.tar.gz` of the platform release the
site documents, checks the keyless signature of the release's `checksums-sha256.txt`, the archive's
checksum and every file's digest, and writes the includes. A failed check stops the build.

This directory is used only when that release has no archive (releases made before the archive
existed). `SOURCE.json` says which release it holds and how it was produced. Never edit these files
by hand: refresh them with `python3 scripts/snippets.py --refresh --verify .` (from a release that
carries the archive) or `--import <archive> --produced-by <text>` (a local render of a release).

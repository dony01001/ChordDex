#!/usr/bin/env bash
set -euo pipefail

# Packages ChordDex into dist/chorddex-module.tar.gz with the layout
# expected by schwung-manager / the Schwung module store:
#
#   chorddex/
#     module.json
#     ui.js
#     help.json
#     dsp.so        <- MIDI-monitor DSP (SEQ mode); REQUIRED since v1.6.0
#     README.md
#     LICENSE
#
# The top-level chorddex/ wrapper matters: schwung-manager extracts the
# tarball straight into modules/tools/, so without the wrapper the files
# would land alongside other tool modules instead of in their own dir.
#
# dist/dsp.so must exist before packaging — run ./build-dsp.sh first
# (locally via Docker, or in CI with CROSS_PREFIX=aarch64-linux-gnu-).

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO_ROOT"

if [ ! -f dist/dsp.so ]; then
    echo "ERROR: dist/dsp.so not found. Run ./build-dsp.sh before packaging." >&2
    exit 1
fi

# Rebuild only the staging dir — keep dist/dsp.so (build-dsp.sh output).
rm -rf dist/chorddex dist/chorddex-module.tar.gz
mkdir -p dist/chorddex

cp module.json dist/chorddex/module.json
cp ui.js       dist/chorddex/ui.js
cp help.json   dist/chorddex/help.json
cp dist/dsp.so dist/chorddex/dsp.so
[ -f LICENSE ]  && cp LICENSE  dist/chorddex/LICENSE
[ -f README.md ] && cp README.md dist/chorddex/README.md

cd dist
tar -czf chorddex-module.tar.gz chorddex/
echo "OK: dist/chorddex-module.tar.gz"
tar -tzf chorddex-module.tar.gz

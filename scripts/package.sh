#!/usr/bin/env bash
set -euo pipefail

# Packages ChordDex into dist/chorddex-module.tar.gz with the layout
# expected by schwung-manager / the Schwung module store:
#
#   chorddex/
#     module.json
#     ui.js
#     help.json
#     README.md
#     LICENSE
#
# The top-level chorddex/ wrapper matters: schwung-manager extracts the
# tarball straight into modules/tools/, so without the wrapper the files
# would land alongside other tool modules instead of in their own dir.

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO_ROOT"

rm -rf dist
mkdir -p dist/chorddex

cp module.json dist/chorddex/module.json
cp ui.js       dist/chorddex/ui.js
cp help.json   dist/chorddex/help.json
[ -f LICENSE ]  && cp LICENSE  dist/chorddex/LICENSE
[ -f README.md ] && cp README.md dist/chorddex/README.md

cd dist
tar -czf chorddex-module.tar.gz chorddex/
echo "OK: dist/chorddex-module.tar.gz"
tar -tzf chorddex-module.tar.gz

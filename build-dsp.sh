#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# build-dsp.sh — Cross-compile the ChordDex MIDI-monitor DSP for Ableton Move
# (aarch64 Linux). Produces dist/dsp.so.
#
# Uses Docker automatically unless CROSS_PREFIX is set (e.g. on an ARM host or
# inside WSL with gcc-aarch64-linux-gnu installed). Same pipeline as idum-fx.
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

cd "$(dirname "$0")"

IMAGE_NAME="chorddex-dsp-builder"

if [ -z "${CROSS_PREFIX:-}" ] && [ ! -f /.dockerenv ]; then
    echo "=== ChordDex DSP build (via Docker) ==="
    if ! docker image inspect "$IMAGE_NAME" &>/dev/null; then
        echo "Building Docker image (first time only)..."
        docker build -t "$IMAGE_NAME" .
    fi
    HOST_PWD="$(pwd)"
    case "$(uname -s)" in
        MINGW*|MSYS*) HOST_PWD="$(pwd -W)" ;;   # Git Bash: use Windows path
    esac
    MSYS_NO_PATHCONV=1 docker run --rm -v "${HOST_PWD}:/build" -w /build "$IMAGE_NAME" \
        bash -c "CROSS_PREFIX=aarch64-linux-gnu- ./build-dsp.sh"
    exit 0
fi

echo "Compiling chorddex monitor DSP (${CROSS_PREFIX}gcc)..."
mkdir -p dist
"${CROSS_PREFIX}gcc" -g -O2 -shared -fPIC -Wall -Wextra \
    dsp/monitor.c \
    -o dist/dsp.so \
    -Ivendor

file dist/dsp.so
echo "Done: dist/dsp.so"

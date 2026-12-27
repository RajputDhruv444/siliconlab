#!/usr/bin/env bash
# Assemble a scratch image from trusted Linux host tools, without fetching a base.
set -euo pipefail
cd "$(dirname "$0")"
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
bash stage.sh "$root"
docker build -t siliconlab-runner:local -f Dockerfile "$root"

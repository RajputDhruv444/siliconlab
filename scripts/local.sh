#!/usr/bin/env bash
# Run from anywhere inside Ubuntu/WSL. Keep all generated files in this checkout.
set -euo pipefail
cd "$(dirname "$0")/.."
fail() { echo "SiliconLab: $*" >&2; exit 1; }
docker info >/dev/null 2>&1 || fail "Start Docker Desktop and enable Ubuntu-24.04 under Resources > WSL Integration."

case "${1:-start}" in
  setup)
    command -v iverilog >/dev/null || fail "Install iverilog in Ubuntu first."
    python3 -c 'import sys; sys.exit(sys.version_info < (3,11))' || fail "Use Python 3.11 or newer in Ubuntu."
    if [[ ! -e .venv ]]; then python3 -m venv .venv; fi
    [[ -x .venv/bin/python ]] || fail "Expected a Linux virtual environment in .venv. See WINDOWS.md."
    .venv/bin/python -m pip install -r requirements.txt
    if [[ "$(node -p 'process.platform + process.versions.node.split(".")[0]' 2>/dev/null || true)" == linux24 ]] && command -v npm >/dev/null; then
      npm ci
      npm run build
    else
      # The official Node image avoids requiring Node or npm on Windows.
      build_user="$(id -u):$(id -g)"
      # Rootless Docker maps the invoking user to UID 0 in the container.
      if docker info --format '{{json .SecurityOptions}}' | grep -q 'name=rootless'; then
        build_user=0:0
      fi
      docker run --rm --user "$build_user" --env HOME=/tmp \
        --mount "type=bind,src=$PWD,dst=/app" --workdir /app \
        node:24-bookworm sh -ec 'npm ci && npm run build'
    fi
    bash runner/build.sh
    echo "Setup complete. Run bash scripts/local.sh to start SiliconLab."
    exit 0 ;;
  start) ;;
  *) fail "Usage: bash scripts/local.sh [setup|start]" ;;
esac

[[ -x .venv/bin/python && -s dist/index.html ]] || fail "Run bash scripts/local.sh setup first."
docker image inspect siliconlab-runner:local >/dev/null 2>&1 || fail "Runner missing. Run bash runner/build.sh."
command -v curl >/dev/null || fail "Install curl in Ubuntu first."
if .venv/bin/python -c 'import socket; exit(socket.socket().connect_ex(("127.0.0.1", 8765)))'; then
  fail "Port 8765 is busy. Close the other server or use the existing SiliconLab window."
fi
.venv/bin/python -m uvicorn server:app --host 127.0.0.1 --port 8765 --log-level warning &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true' EXIT
trap 'exit 130' INT TERM
url=http://127.0.0.1:8765/
for ((attempt=0; attempt<60; attempt++)); do
  kill -0 "$pid" 2>/dev/null || fail "Server exited. Check the error above and close any other server on port 8765."
  if curl --noproxy '*' -fs --max-time 1 "$url" | cmp -s - dist/index.html; then
    echo "Open $url in Windows. Keep this window open. Press Ctrl+C to stop."
    wait "$pid"
    exit 0
  fi
  sleep 0.25
done
fail "Server did not respond on port 8765."

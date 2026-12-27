#!/usr/bin/env bash
# Run from anywhere inside Ubuntu/WSL. Keep all generated files in this checkout.
set -euo pipefail
cd "$(dirname "$0")/.."
fail() { echo "SiliconLab: $*" >&2; exit 1; }
docker info >/dev/null 2>&1 || fail "Start Docker Engine. On WSL, check Docker Desktop > Resources > WSL Integration."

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
      # Export only the compiled frontend. Build steps get no writable checkout.
      docker build -f scripts/Dockerfile.ui --output type=local,dest=dist .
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

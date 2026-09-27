#!/usr/bin/env bash

# Clean shutdown of all background services on exit or Ctrl+C
cleanup() {
  trap - EXIT INT TERM
  kill $(jobs -p) 2>/dev/null || true
  wait 2>/dev/null || true
}
trap cleanup EXIT INT TERM

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=========================================="
echo " Starting Wall-Dec Services"
echo " - Image Search : http://localhost:8000"
echo " - Backend      : http://localhost:4000"
echo " - Frontend     : http://localhost:5173"
echo " Press Ctrl+C to stop all services"
echo "=========================================="

# 1. Image Search Service
(
  cd "$PROJECT_ROOT/image-search-service" || exit 1
  if [ ! -d "venv" ]; then
    echo "[Image Search] Setting up venv..."
    python3 -m venv venv
    ./venv/bin/pip install -r requirements.txt
  fi
  exec ./venv/bin/uvicorn main:app --reload --port 8000
) &

# 2. Backend Service
(
  cd "$PROJECT_ROOT/backend" || exit 1
  exec npm run dev
) &

# 3. Frontend Service
(
  cd "$PROJECT_ROOT/frontend" || exit 1
  exec npm run dev
) &

wait

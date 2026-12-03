#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
CMS_DIR="$ROOT_DIR/../restaurant-menu-cms"
ENGINE_DIR="$ROOT_DIR/../restaurant-engine"
LOG_DIR="$(mktemp -d "${TMPDIR:-/tmp}/drip-local-stack.XXXXXX")"
PIDS=()

cleanup() {
  trap - INT TERM EXIT
  for pid in "${PIDS[@]}"; do
    kill "$pid" 2>/dev/null || true
  done
  for pid in "${PIDS[@]}"; do
    wait "$pid" 2>/dev/null || true
  done
  printf '\nLocal services stopped. Logs were in %s\n' "$LOG_DIR"
}

trap cleanup INT TERM EXIT

for required in \
  "$ENGINE_DIR/node_modules/.bin/tsx" \
  "$ROOT_DIR/node_modules/.bin/vite"; do
  if [[ ! -e "$required" ]]; then
    printf 'Missing required local file or dependency: %s\n' "$required" >&2
    exit 1
  fi
done

if [[ ! -f "$ENGINE_DIR/.env" ]]; then
  cp "$ENGINE_DIR/.env.example" "$ENGINE_DIR/.env"
  printf 'Created %s from its example. Set local PostgreSQL and staff values before continuing.\n' "$ENGINE_DIR/.env"
fi

if ! command -v curl >/dev/null 2>&1; then
  printf 'curl is required for local service readiness checks.\n' >&2
  exit 1
fi

start_service() {
  local name="$1"
  local directory="$2"
  shift 2
  (
    cd "$directory"
    exec "$@"
  ) >"$LOG_DIR/$name.log" 2>&1 &
  PIDS+=("$!")
  printf 'Starting %-12s (log: %s/%s.log)\n' "$name" "$LOG_DIR" "$name"
}

wait_for_service() {
  local name="$1"
  local url="$2"
  local pid="$3"
  for _ in {1..90}; do
    if curl --connect-timeout 1 --max-time 2 -fsS "$url" >/dev/null 2>&1; then
      printf 'Ready: %s (%s)\n' "$name" "$url"
      return
    fi
    if ! kill -0 "$pid" 2>/dev/null; then
      printf '%s exited during startup. Check %s/%s.log\n' "$name" "$LOG_DIR" "$name" >&2
      exit 1
    fi
    sleep 1
  done
  printf '%s did not become ready. Check %s/%s.log\n' "$name" "$LOG_DIR" "$name" >&2
  exit 1
}

(
  cd "$ENGINE_DIR"
  corepack pnpm db:setup
)

start_service "engine" "$ENGINE_DIR" ./node_modules/.bin/tsx watch src/server.ts
start_service "frontend" "$ROOT_DIR" env VITE_OPERATIONS_API_URL="${VITE_OPERATIONS_API_URL:-http://127.0.0.1:4000/api/v1}" VITE_MENU_RESTAURANT_ID="${VITE_MENU_RESTAURANT_ID:-11111111-1111-4111-8111-111111111111}" ./node_modules/.bin/vite --host "${FRONTEND_HOST:-0.0.0.0}" --port 5173

wait_for_service "Operations engine" "http://127.0.0.1:4000/ready" "${PIDS[0]}"
wait_for_service "Frontend" "http://127.0.0.1:5173/" "${PIDS[1]}"

printf '\nOpen the frontend: http://127.0.0.1:5173\n'
printf 'For phone testing, use this computer\\x27s LAN IP and allow it in engine CORS_ORIGINS.\n'
printf 'Press Ctrl+C to stop all services.\n'
printf 'Orders, menu, and staff data now use local PostgreSQL; no Strapi or menu-feed service is started.\n'
wait

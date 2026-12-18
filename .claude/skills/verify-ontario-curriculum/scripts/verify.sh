#!/usr/bin/env bash
# Drive the ontario-curriculum Next.js app for verification.
# Usage: verify.sh launch | doctor | shot <path> [name] | stop
set -euo pipefail

ROOT="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
STATE="$ROOT/.verify"            # self-ignored; evidence lives in $STATE/evidence
LOCK="$ROOT/.next/dev/lock"      # written by `next dev`: {"pid","port","appUrl",...}
PORT="${VERIFY_PORT:-3100}"
PLAYWRIGHT="playwright@1.66.1"

mkdir -p "$STATE/evidence"
[ -f "$STATE/.gitignore" ] || echo '*' > "$STATE/.gitignore"

lock_field() { node -e 'try{console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))[process.argv[2]])}catch{process.exit(1)}' "$LOCK" "$1"; }
alive() { [ -f "$LOCK" ] && kill -0 "$(lock_field pid)" 2>/dev/null; }

url() {
  alive || { echo "no live next dev server for $ROOT (run: verify.sh launch)" >&2; exit 1; }
  lock_field appUrl
}

case "${1:-}" in
  launch)
    if alive; then
      # Next allows one dev server per checkout. Reuse it, read-only, and never stop it.
      if [ "$(cat "$STATE/started.pid" 2>/dev/null)" = "$(lock_field pid)" ]; then
        echo "RUNNING $(lock_field appUrl) pid $(lock_field pid) (started by verify.sh)"
      else
        echo "REUSED $(lock_field appUrl) pid $(lock_field pid) (not started by verify.sh; do not stop it)"
      fi
      exit 0
    fi
    (cd "$ROOT" && nohup pnpm exec next dev --port "$PORT" > "$STATE/dev.log" 2>&1 &)
    for _ in $(seq 1 60); do
      if alive && curl -sf -o /dev/null "$(lock_field appUrl)/"; then
        lock_field pid > "$STATE/started.pid"
        echo "STARTED $(lock_field appUrl) pid $(cat "$STATE/started.pid") log $STATE/dev.log"
        exit 0
      fi
      sleep 1
    done
    echo "dev server not ready after 60s; log:" >&2; cat "$STATE/dev.log" >&2; exit 1
    ;;
  doctor)
    U="$(url)"
    code="$(curl -s -o "$STATE/doctor.html" -w '%{http_code}' "$U/")"
    title="$(grep -o '<title>[^<]*</title>' "$STATE/doctor.html" | head -1 || true)"
    owner="reused (not ours)"; [ -f "$STATE/started.pid" ] && [ "$(cat "$STATE/started.pid")" = "$(lock_field pid)" ] && owner="started by verify.sh"
    echo "url=$U http=$code $title pid=$(lock_field pid) owner=$owner commit=$(git -C "$ROOT" rev-parse --short HEAD)"
    [ "$code" = 200 ] && [ -n "$title" ] || { echo "UNHEALTHY" >&2; exit 1; }
    ;;
  shot)
    # Headless full-page screenshot through installed Google Chrome (no browser download).
    path="${2:?usage: verify.sh shot <path> [name]}"
    U="$(url)"
    out="$STATE/evidence/${3:-$(date +%Y%m%d-%H%M%S)}.png"
    npx -y "$PLAYWRIGHT" screenshot --channel chrome --full-page "$U$path" "$out" >/dev/null
    echo "$out"
    ;;
  stop)
    # Kill only the server this script started; evidence stays in $STATE/evidence.
    if [ -f "$STATE/started.pid" ]; then
      kill "$(cat "$STATE/started.pid")" 2>/dev/null || true
      rm -f "$STATE/started.pid"
      echo "stopped; evidence kept in $STATE/evidence"
    else
      echo "nothing started by verify.sh; left any running server alone"
    fi
    ;;
  *) echo "usage: verify.sh launch | doctor | shot <path> [name] | stop" >&2; exit 2 ;;
esac

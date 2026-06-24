#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CRON_EXPR="${CRON_EXPR:-30 14 * * *}"
RUNNER="$ROOT_DIR/scripts/run-blog-bot.sh"
MARKER="# reservity-blog-bot"

if [[ ! -x "$RUNNER" ]]; then
  chmod +x "$RUNNER"
fi

TMP_FILE="$(mktemp)"
trap 'rm -f "$TMP_FILE"' EXIT

if crontab -l > "$TMP_FILE" 2>/dev/null; then
  true
else
  : > "$TMP_FILE"
fi

grep -v "$MARKER" "$TMP_FILE" > "${TMP_FILE}.clean" || true
mv "${TMP_FILE}.clean" "$TMP_FILE"

{
  cat "$TMP_FILE"
  echo "$CRON_EXPR bash $RUNNER $MARKER"
} > "${TMP_FILE}.new"

crontab "${TMP_FILE}.new"

echo "Cron instalado: $CRON_EXPR"
echo "Comando: bash $RUNNER"
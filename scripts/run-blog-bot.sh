#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_DIR="$ROOT_DIR/logs"
mkdir -p "$LOG_DIR"
PATH="/usr/local/bin:/usr/bin:/bin:$PATH"

NPM_BIN="$(command -v npm || true)"
if [[ -z "$NPM_BIN" ]]; then
  echo "npm no esta disponible en PATH" >> "$LOG_DIR/blog-bot.log"
  exit 1
fi

cd "$ROOT_DIR"

if [[ ! -d "$ROOT_DIR/node_modules" ]]; then
  "$NPM_BIN" install --no-audit --no-fund
fi

"$NPM_BIN" run blog:generate >> "$LOG_DIR/blog-bot.log" 2>&1

if [[ -n "$(git status --porcelain blog/index.html blog/posts blog/assets/generated automation/generated-topics.json 2>/dev/null)" ]]; then
  git add blog/index.html blog/posts blog/assets/generated automation/generated-topics.json
  git commit -m "chore(blog): auto publish daily post"
  git push origin main
fi
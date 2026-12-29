#!/usr/bin/env bash
set -euo pipefail
for file in core.mjs app.mjs test.mjs ops/*.mjs wordpress/*/*.js; do node --check "$file"; done
for file in ops/*.php wordpress/*/*.php; do php -l "$file"; done
bash -n ops/release.sh
node test.mjs
node --test tests/*.test.mjs

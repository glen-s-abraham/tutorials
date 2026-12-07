#!/usr/bin/env sh
set -eu

echo "$ node -v"
node -v
echo ""
echo "$ node receipt.ts"
node receipt.ts
echo ""
echo "$ node enum-trap.ts"
set +e
ERR_OUT=$(node enum-trap.ts 2>&1)
ERR_CODE=$?
set -e
echo "$ERR_OUT" | grep -E "ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX|enum" | head -n 3
if [ "$ERR_CODE" -eq 0 ]; then
  echo "Expected enum-trap.ts to fail in strip-only mode!" >&2
  exit 1
fi
echo ""
echo "[VERIFIED] Native TS runs with 0 flags; enum needs union/as-const!"

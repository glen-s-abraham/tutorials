#!/usr/bin/env sh
set -eu

PAYLOAD="report.csv; cat .env.example"

echo "$ python3 --version"
python3 --version
echo ""
echo "$ python3 unsafe_report.py \"$PAYLOAD\""
UNSAFE_OUT=$(python3 unsafe_report.py "$PAYLOAD")
echo "$UNSAFE_OUT"
echo "$UNSAFE_OUT" | grep -q "DB_PASS=" || { echo "Expected leak in unsafe demo!" >&2; exit 1; }
echo ""
echo "$ python3 safe_report.py \"$PAYLOAD\""
SAFE_OUT=$(python3 safe_report.py "$PAYLOAD")
echo "$SAFE_OUT"
echo "$SAFE_OUT" | grep -q "DB_PASS=" && { echo "Unexpected leak in safe demo!" >&2; exit 1; }
echo "$SAFE_OUT" | grep -q "^rc=1:" || { echo "Expected non-zero rc for invalid literal filename!" >&2; exit 1; }
echo ""
echo "[VERIFIED] shell=True leaked .env.example; arg list + -- blocked injection!"

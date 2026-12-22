#!/bin/sh
set -eu
echo "Node runtime: $(node -v)"
echo "Checking compose.yaml..."
grep -E "image:|ports:|restart:" compose.yaml
echo ""
node watchdog-tuner.mjs

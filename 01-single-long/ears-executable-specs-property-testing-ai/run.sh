#!/usr/bin/env sh
set -e

echo "=== Runtime & Package Versions ==="
node -v
node -e "import('fs').then(fs => { const p = JSON.parse(fs.readFileSync('package.json','utf8')); console.log('fast-check:', p.dependencies['fast-check'], '| zod:', p.dependencies.zod); })"

echo ""
echo "=== 1. Naive AI Checkout: 3 Happy-Path Unit Tests (Convincing Wrongness) ==="
node --test --test-reporter=spec test/example-unit.test.mjs

echo ""
echo "=== 2. EARS Property Falsification on Naive Checkout (fast-check, 1000 runs, seed 20261230) ==="
if TARGET=naive node --test --test-reporter=spec test/ears-properties.test.mjs; then
  echo "ERROR: Naive checkout unexpectedly passed EARS properties!"
  exit 1
else
  echo "-> Confirmed: fast-check falsified naive checkout and shrunk counterexamples automatically."
fi

echo ""
echo "=== 3. Same EARS Property Suite on Guarded Checkout (1000 runs x 3 properties = 3000 checks) ==="
TARGET=guarded node --test --test-reporter=spec test/ears-properties.test.mjs

echo ""
echo "=== 4. Three-Tier Agent Boundary Gate Verification ==="
node --test --test-reporter=spec test/boundary-gate.test.mjs

echo ""
echo "ALL_VERIFICATIONS_PASSED"

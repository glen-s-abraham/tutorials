#!/usr/bin/env sh
set -e

node -v
node demo.mjs
node --test --test-reporter=spec agent-budget-guard.test.mjs

#!/usr/bin/env sh
set -eu
node --version
node scripts/audit-spec.mjs
node --test test/sprintdesk.test.mjs

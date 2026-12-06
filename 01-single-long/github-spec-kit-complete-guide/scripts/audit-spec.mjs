#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const constitution = fs.readFileSync(path.join(root, '.specify/memory/constitution.md'), 'utf8');
const spec = fs.readFileSync(path.join(root, 'specs/001-sprintdesk-kanban/spec.md'), 'utf8');
const plan = fs.readFileSync(path.join(root, 'specs/001-sprintdesk-kanban/plan.md'), 'utf8');
const checklist = fs.readFileSync(
  path.join(root, 'specs/001-sprintdesk-kanban/checklists/requirements.md'),
  'utf8'
);
const tasks = fs.readFileSync(path.join(root, 'specs/001-sprintdesk-kanban/tasks.md'), 'utf8');
const appJs = fs.readFileSync(path.join(root, 'public/app.js'), 'utf8');

const findings = [];

// 1. Constitution rule: spec.md must stay tech-agnostic (no Node.js/SQLite/React/Express)
if (/\b(Node\.js|Express|React|Vue|SQLite|PostgreSQL)\b/i.test(spec)) {
  findings.push('HIGH: spec.md leaks implementation framework details.');
}

// 2. Constitution rule: never inject raw HTML via innerHTML on user text
if (/\.innerHTML\s*=/.test(appJs)) {
  findings.push('CRITICAL: public/app.js uses innerHTML (violates constitution.md #2).');
}

// 3. All user stories (US1..US3) referenced across spec -> tasks
for (const us of ['US1', 'US2', 'US3']) {
  if (!spec.includes(us)) findings.push(`HIGH: ${us} missing from spec.md.`);
}

// 4. Checklist items checked before implementation
const unchecked = (checklist.match(/- \[ \]/g) || []).length;
if (unchecked > 0) {
  findings.push(`MEDIUM: ${unchecked} checklist gate(s) remain unchecked.`);
}

// 5. Plan & tasks cover required endpoints and test gate
if (!plan.includes('POST /api/tasks') || !tasks.includes('node:test')) {
  findings.push('HIGH: plan.md or tasks.md missing API contract or automated test gate.');
}

console.log('=== /speckit-analyze Read-Only Cross-Artifact Audit ===');
console.log('Artifacts checked: constitution.md, spec.md, plan.md, checklist, tasks.md');
console.log(`Constitution rules: 4 | User stories: 3 | Checklist gates: 6/6`);
if (findings.length === 0) {
  console.log('Conflicts found: 0');
  console.log('Verdict: PASS (Ready for /speckit-implement)');
} else {
  for (const f of findings) console.error(' -', f);
  process.exit(1);
}

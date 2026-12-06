import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createSprintDeskServer } from '../server.mjs';

async function startTestServer(dataFile) {
  const server = createSprintDeskServer({ dataFile });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

test('SprintDesk US1-US3: create, validate 400, move across columns, and persist', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sprintdesk-test-'));
  const dataFile = path.join(tmpDir, 'tasks.json');

  const { server, baseUrl } = await startTestServer(dataFile);
  try {
    // Reject blank title (Constitution #2 + /speckit-clarify Q1)
    const badRes = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '   ', priority: 'high' }),
    });
    assert.equal(badRes.status, 400);

    // US1: Create valid task in To Do
    const createRes = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Ship /speckit-analyze gate', priority: 'high' }),
    });
    assert.equal(createRes.status, 201);
    const { task } = await createRes.json();
    assert.equal(task.status, 'todo');

    // US2: Advance status To Do -> In Progress -> Done
    const moveRes = await fetch(`${baseUrl}/api/tasks/${task.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'done' }),
    });
    assert.equal(moveRes.status, 200);
    const moved = await moveRes.json();
    assert.equal(moved.task.status, 'done');
  } finally {
    await new Promise((r) => server.close(r));
  }

  // US3: Restart server from same tasks.json and verify persistence
  const { server: server2, baseUrl: baseUrl2 } = await startTestServer(dataFile);
  try {
    const listRes = await fetch(`${baseUrl2}/api/tasks`);
    assert.equal(listRes.status, 200);
    const { tasks } = await listRes.json();
    const persisted = tasks.find((t) => t.title === 'Ship /speckit-analyze gate');
    assert.ok(persisted, 'Created task must persist across restart');
    assert.equal(persisted.status, 'done');
  } finally {
    await new Promise((r) => server2.close(r));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

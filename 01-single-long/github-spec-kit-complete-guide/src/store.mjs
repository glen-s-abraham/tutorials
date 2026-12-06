import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const ALLOWED_STATUSES = ['todo', 'in-progress', 'done'];
export const ALLOWED_PRIORITIES = ['high', 'medium', 'low'];

export const DEFAULT_SEED_TASKS = [
  {
    id: 'tsk_seed01',
    title: 'Verify Stripe webhook idempotency keys',
    priority: 'high',
    status: 'todo',
    createdAt: '2026-12-06T04:00:00.000Z',
  },
  {
    id: 'tsk_seed02',
    title: 'Audit RBAC scopes for read-only sub-agents',
    priority: 'medium',
    status: 'in-progress',
    createdAt: '2026-12-06T04:15:00.000Z',
  },
  {
    id: 'tsk_seed03',
    title: 'Add Docker healthcheck to API container',
    priority: 'low',
    status: 'done',
    createdAt: '2026-12-06T04:30:00.000Z',
  },
];

export function validateNewTask(payload) {
  const title = typeof payload?.title === 'string' ? payload.title.trim() : '';
  if (!title || title.length > 120) {
    return { ok: false, error: 'Task title must be 1 to 120 characters.' };
  }
  const priority = String(payload?.priority || 'medium').toLowerCase();
  if (!ALLOWED_PRIORITIES.includes(priority)) {
    return { ok: false, error: `Invalid priority "${priority}".` };
  }
  const status = String(payload?.status || 'todo').toLowerCase();
  if (!ALLOWED_STATUSES.includes(status)) {
    return { ok: false, error: `Invalid status "${status}".` };
  }
  return {
    ok: true,
    task: {
      id: `tsk_${crypto.randomBytes(3).toString('hex')}`,
      title,
      priority,
      status,
      createdAt: new Date().toISOString(),
    },
  };
}

export class TaskStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.tasks = this.#load();
  }

  #load() {
    if (this.filePath && fs.existsSync(this.filePath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // fallback to default seed
      }
    }
    return DEFAULT_SEED_TASKS.map((t) => ({ ...t }));
  }

  #save() {
    if (!this.filePath) return;
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(this.tasks, null, 2) + '\n', 'utf8');
  }

  list() {
    return this.tasks.map((t) => ({ ...t }));
  }

  create(payload) {
    const res = validateNewTask(payload);
    if (!res.ok) return res;
    this.tasks.unshift(res.task);
    this.#save();
    return { ok: true, task: res.task };
  }

  updateStatus(id, status) {
    const next = String(status || '').toLowerCase();
    if (!ALLOWED_STATUSES.includes(next)) {
      return { ok: false, code: 400, error: `Invalid status "${next}".` };
    }
    const task = this.tasks.find((t) => t.id === id);
    if (!task) {
      return { ok: false, code: 404, error: `Task "${id}" not found.` };
    }
    task.status = next;
    this.#save();
    return { ok: true, task: { ...task } };
  }

  remove(id) {
    const idx = this.tasks.findIndex((t) => t.id === id);
    if (idx === -1) return { ok: false, code: 404, error: `Task "${id}" not found.` };
    this.tasks.splice(idx, 1);
    this.#save();
    return { ok: true };
  }
}

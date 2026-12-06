import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { TaskStore } from './src/store.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
      if (body.length > 32768) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

export function createSprintDeskServer({ dataFile = path.join(__dirname, 'data', 'tasks.json') } = {}) {
  const store = new TaskStore(dataFile);

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = url.pathname;

    if (pathname === '/api/tasks' && req.method === 'GET') {
      return sendJson(res, 200, { tasks: store.list() });
    }

    if (pathname === '/api/tasks' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const created = store.create(body);
        if (!created.ok) return sendJson(res, 400, { error: created.error });
        return sendJson(res, 201, { task: created.task });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    const idMatch = pathname.match(/^\/api\/tasks\/([a-zA-Z0-9_-]+)$/);
    if (idMatch && req.method === 'PATCH') {
      try {
        const body = await readJsonBody(req);
        const updated = store.updateStatus(idMatch[1], body.status);
        if (!updated.ok) return sendJson(res, updated.code || 400, { error: updated.error });
        return sendJson(res, 200, { task: updated.task });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    if (idMatch && req.method === 'DELETE') {
      const removed = store.remove(idMatch[1]);
      if (!removed.ok) return sendJson(res, removed.code || 404, { error: removed.error });
      res.writeHead(204);
      return res.end();
    }

    const fileRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const safePath = path.normalize(path.join(PUBLIC_DIR, fileRel));
    if (!safePath.startsWith(PUBLIC_DIR) || !fs.existsSync(safePath) || fs.statSync(safePath).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }

    const ext = path.extname(safePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(safePath).pipe(res);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const port = Number(process.env.PORT || 4173);
  const server = createSprintDeskServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`SprintDesk running at http://127.0.0.1:${port}`);
  });
}

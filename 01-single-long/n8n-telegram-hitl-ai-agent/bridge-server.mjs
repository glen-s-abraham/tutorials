import crypto from 'node:crypto';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const DEFAULT_TIMEOUT_MS = 20 * 60 * 1000; // 20-minute render timeout
const MAX_BODY_BYTES = 1024 * 1024; // 1 MiB request cap

export const MODEL_PRESETS = Object.freeze({
  fast: 'local-agent-fast',
  balanced: 'local-agent-balanced',
  deep: 'local-agent-deep',
});

export function verifyBearerToken(authHeader, expectedToken) {
  if (!authHeader || !expectedToken || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  const provided = Buffer.from(authHeader.slice(7).trim(), 'utf8');
  const expected = Buffer.from(expectedToken, 'utf8');
  if (provided.length !== expected.length) return false;
  return crypto.timingSafeEqual(provided, expected);
}

export function validateAgentPayload(payload) {
  const errors = [];
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, errors: ['Payload must be a JSON object'] };
  }
  const requiredStrings = ['conversationId', 'status', 'title', 'caption', 'artifactPath', 'sha256'];
  for (const key of requiredStrings) {
    if (typeof payload[key] !== 'string' || payload[key].trim().length === 0) {
      errors.push(`Missing or invalid string field: ${key}`);
    }
  }
  if (!['staged', 'revised'].includes(payload.status)) {
    errors.push('status must be "staged" or "revised"');
  }
  if (!Number.isInteger(payload.revision) || payload.revision < 1) {
    errors.push('revision must be a positive integer');
  }
  if (typeof payload.sha256 === 'string' && !/^[a-f0-9]{64}$/i.test(payload.sha256)) {
    errors.push('sha256 must be a 64-char hex digest');
  }
  return { valid: errors.length === 0, errors };
}

class SingleLaneQueue {
  constructor() {
    this.tail = Promise.resolve();
    this.depth = 0;
  }

  enqueue(taskFn) {
    this.depth += 1;
    const next = this.tail.then(taskFn, taskFn);
    this.tail = next.finally(() => {
      this.depth = Math.max(0, this.depth - 1);
    });
    return next;
  }
}

export function createMockRunner() {
  const sessions = new Map();

  return async function runMockAgent(req) {
    const isResume = Boolean(req.resumeConversationId && sessions.has(req.resumeConversationId));
    const conversationId = isResume
      ? req.resumeConversationId
      : `conv_${crypto.randomBytes(6).toString('hex')}`;

    const prev = sessions.get(conversationId) || { revision: 0, notes: [] };
    const revision = prev.revision + 1;
    const notes = [...prev.notes, req.prompt];
    sessions.set(conversationId, { revision, notes });

    const preset = MODEL_PRESETS[req.modelPreset] || MODEL_PRESETS.balanced;
    const effort = ['low', 'medium', 'high'].includes(req.effort) ? req.effort : 'medium';
    const title = isResume
      ? 'Zero-Port Local AI Agent (Revised Hook)'
      : 'Zero-Port Local AI Agent Demo';
    const caption = isResume
      ? `Rev ${revision}: Tighter hook + "${req.prompt}" [${preset}/${effort}]`
      : `Draft ${revision}: Built from ${notes.length} note(s) [${preset}/${effort}]`;
    const artifactBody = JSON.stringify({ conversationId, revision, title, caption, notes });
    const sha256 = crypto.createHash('sha256').update(artifactBody).digest('hex');

    return {
      conversationId,
      status: isResume ? 'revised' : 'staged',
      revision,
      title,
      caption,
      artifactPath: `staging/${conversationId}-rev${revision}.mp4`,
      sha256,
    };
  };
}

export function createCliRunner({ bin = 'agy', timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  return function runCliAgent(req) {
    return new Promise((resolve, reject) => {
      const args = ['run', '--json', '--model', MODEL_PRESETS[req.modelPreset] || MODEL_PRESETS.balanced];
      if (req.effort) args.push('--effort', String(req.effort));
      if (req.resumeConversationId) args.push('--resume', String(req.resumeConversationId));
      args.push('--prompt', String(req.prompt));

      const child = spawn(bin, args, { shell: false, stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '';
      let stderr = '';
      const timer = setTimeout(() => {
        child.kill('SIGTERM');
        reject(new Error(`Agent CLI timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      child.stdout.on('data', (chunk) => {
        stdout += chunk.toString('utf8');
      });
      child.stderr.on('data', (chunk) => {
        stderr += chunk.toString('utf8');
      });
      child.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        if (code !== 0) {
          return reject(new Error(`Agent CLI exited with ${code}: ${stderr.trim()}`));
        }
        try {
          resolve(JSON.parse(stdout.trim()));
        } catch (err) {
          reject(new Error(`Invalid JSON from agent CLI: ${err.message}`));
        }
      });
    });
  };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        req.destroy();
        return reject(new Error('Request body exceeds 1 MiB limit'));
      }
      raw += chunk.toString('utf8');
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Malformed JSON request body'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, body) {
  const json = JSON.stringify(body);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(json),
  });
  res.end(json);
}

export function createBridgeServer({
  bearerToken = process.env.BRIDGE_BEARER_TOKEN || 'demo-local-token',
  timeoutMs = Number(process.env.BRIDGE_TIMEOUT_MS || DEFAULT_TIMEOUT_MS),
  runner = null,
} = {}) {
  const queue = new SingleLaneQueue();
  const activeRunner =
    runner ||
    (process.env.AGENT_MODE === 'cli'
      ? createCliRunner({ bin: process.env.AGENT_CLI_BIN || 'agy', timeoutMs })
      : createMockRunner());

  const server = http.createServer(async (req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
      return sendJson(res, 200, { ok: true, queueDepth: queue.depth, timeoutMs });
    }

    if (req.method !== 'POST' || req.url !== '/run') {
      return sendJson(res, 404, { error: 'Not found' });
    }

    if (!verifyBearerToken(req.headers.authorization, bearerToken)) {
      return sendJson(res, 401, { error: 'Unauthorized: invalid bearer token' });
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }

    if (typeof body.prompt !== 'string' || body.prompt.trim().length < 3) {
      return sendJson(res, 400, { error: 'prompt must be a non-empty string' });
    }

    try {
      const result = await queue.enqueue(() => activeRunner(body));
      const schemaCheck = validateAgentPayload(result);
      if (!schemaCheck.valid) {
        return sendJson(res, 502, {
          error: 'Agent response failed JSON Schema validation',
          details: schemaCheck.errors,
        });
      }
      return sendJson(res, 200, { ok: true, queueDepth: queue.depth, data: result });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  });

  server.requestTimeout = timeoutMs + 5000;
  server.headersTimeout = 30000;
  return server;
}

const isMain = process.argv[1] && pathToFile(process.argv[1]) === fileURLToPath(import.meta.url);
function pathToFile(p) {
  return p.startsWith('file://') ? fileURLToPath(p) : p;
}

if (isMain) {
  const host = process.env.BRIDGE_BIND_HOST || '127.0.0.1';
  const port = Number(process.env.BRIDGE_PORT || 8787);
  const server = createBridgeServer();
  server.listen(port, host, () => {
    console.log(`[bridge] Listening on http://${host}:${port} (timeout=${DEFAULT_TIMEOUT_MS}ms)`);
  });
}

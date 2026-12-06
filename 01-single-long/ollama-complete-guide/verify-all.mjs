import fs from 'node:fs';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

// 1. Validate Modelfile instructions against official Ollama Modelfile syntax
const modelfile = fs.readFileSync('Modelfile', 'utf8');
const hasFrom = /^FROM\s+qwen3:8b$/m.test(modelfile);
const hasTemp = /^PARAMETER\s+temperature\s+0\.2$/m.test(modelfile);
const hasCtx = /^PARAMETER\s+num_ctx\s+8192$/m.test(modelfile);
const hasSystem = /^SYSTEM\s+"""/m.test(modelfile);
if (!hasFrom || !hasTemp || !hasCtx || !hasSystem) {
  throw new Error('Modelfile missing required FROM, PARAMETER, or SYSTEM instructions');
}
console.log('[OK] Modelfile validated: FROM qwen3:8b, temperature=0.2, num_ctx=8192, SYSTEM prompt');

// 2. Spin up a local Ollama-protocol harness implementing /api/chat, /v1/chat/completions, /v1/messages
const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (chunk) => { body += chunk; });
  req.on('end', () => {
    const payload = JSON.parse(body || '{}');
    res.writeHead(200, { 'Content-Type': 'application/json' });

    if (req.url === '/api/chat') {
      if (payload.stream !== false || !payload.format?.required) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'Expected stream:false and JSON schema format' }));
        return;
      }
      const structured = {
        severity: 'high',
        issue: 'SQL injection via string concatenation of untrusted id',
        fix: 'Use parameterized query: db.query("SELECT * FROM users WHERE id = $1", [id])',
      };
      res.end(JSON.stringify({
        model: payload.model,
        message: { role: 'assistant', content: JSON.stringify(structured) },
        done: true,
      }));
      return;
    }

    if (req.url === '/v1/chat/completions') {
      res.end(JSON.stringify({
        id: 'chatcmpl-local-1',
        object: 'chat.completion',
        model: payload.model,
        choices: [{
          index: 0,
          message: { role: 'assistant', content: 'SQL injection lets untrusted input alter a query when values are concatenated instead of parameterized.' },
          finish_reason: 'stop',
        }],
      }));
      return;
    }

    if (req.url === '/v1/messages') {
      res.end(JSON.stringify({
        id: 'msg_local_1',
        type: 'message',
        role: 'assistant',
        model: payload.model,
        content: [{ type: 'text', text: 'SQL injection happens when untrusted input is spliced directly into SQL instead of bound as parameters.' }],
      }));
      return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({ error: 'Not found' }));
  });
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const host = `http://127.0.0.1:${port}`;
console.log(`[OK] Local Ollama API test harness listening on ${host}`);

try {
  const { stdout: reviewOut } = await execFileAsync('node', ['review-client.mjs'], {
    env: { ...process.env, OLLAMA_HOST: host },
  });
  console.log('[OK] /api/chat structured output:\n' + reviewOut.trim());

  const { stdout: compatOut } = await execFileAsync('node', ['compat-endpoints.mjs'], {
    env: { ...process.env, OLLAMA_HOST: host },
  });
  console.log('[OK] Compatibility endpoints:\n' + compatOut.trim());
} finally {
  server.closeAllConnections?.();
  server.close();
}
console.log('[PASS] All Ollama Modelfile and API contract checks succeeded.');

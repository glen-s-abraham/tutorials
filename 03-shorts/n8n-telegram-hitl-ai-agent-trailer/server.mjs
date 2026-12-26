import http from 'node:http';
import { createBridgeServer } from './bridge-server.mjs';
import { HitlJobController } from './hitl-state-machine.mjs';

const PORT = Number(process.env.PORT || 4173);
const DEMO_TOKEN = 'demo-ui-local-token-32bytes';
const DEMO_CHAT_ID = '123456789';

const HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Local n8n + Telegram HITL AI Agent Demo</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    background: #0b1017; color: #e6edf3; height: 100vh; overflow: hidden;
    display: flex; flex-direction: column;
  }
  header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 24px; background: #121821; border-bottom: 1px solid #263040;
  }
  .brand { display: flex; align-items: center; gap: 10px; font-weight: 800; font-size: 16px; }
  .dot { width: 10px; height: 10px; border-radius: 50%; background: #34d399; box-shadow: 0 0 10px #34d399; }
  .pill {
    font-family: "JetBrains Mono", monospace; font-size: 12px; font-weight: 700;
    padding: 5px 12px; border-radius: 999px; border: 1px solid #334155; background: #1e293b; color: #38bdf8;
  }
  main { flex: 1; display: grid; grid-template-columns: 440px 1fr; gap: 18px; padding: 18px 24px; min-height: 0; }
  .panel {
    background: #121821; border: 1px solid #263040; border-radius: 14px;
    display: flex; flex-direction: column; overflow: hidden; min-height: 0;
  }
  .panel-head {
    padding: 12px 16px; background: #161e2b; border-bottom: 1px solid #263040;
    display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 700;
  }
  .chat-body { flex: 1; padding: 14px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
  .msg { max-width: 90%; padding: 10px 13px; border-radius: 12px; font-size: 13.5px; line-height: 1.42; }
  .msg.user { align-self: flex-end; background: #1d4ed8; color: #f8fafc; border-bottom-right-radius: 3px; }
  .msg.bot { align-self: flex-start; background: #1e293b; border: 1px solid #334155; border-bottom-left-radius: 3px; }
  .preview-card {
    margin-top: 8px; padding: 10px 12px; border-radius: 10px;
    background: #0f172a; border: 1px solid #38bdf8; font-family: "JetBrains Mono", monospace; font-size: 11.5px;
  }
  .inline-kb { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; margin-top: 9px; }
  .kb-btn {
    border: 1px solid #334155; background: #0f172a; color: #e2e8f0; border-radius: 8px;
    padding: 8px 10px; font-weight: 700; font-size: 12.5px; cursor: pointer;
  }
  .kb-btn.post { border-color: #34d399; color: #34d399; }
  .kb-btn.edit { border-color: #fbbf24; color: #fbbf24; }
  .kb-btn.discard { border-color: #f87171; color: #f87171; }
  .chat-actions {
    padding: 10px 14px; border-top: 1px solid #263040; background: #161e2b;
    display: flex; gap: 8px; flex-wrap: wrap;
  }
  .act-btn {
    padding: 7px 11px; border-radius: 8px; border: 1px solid #334155;
    background: #1e293b; color: #f1f5f9; font-size: 12px; font-weight: 600; cursor: pointer;
  }
  .act-btn.primary { background: #0284c7; border-color: #38bdf8; }
  .canvas-body { flex: 1; padding: 18px; display: flex; flex-direction: column; gap: 16px; }
  .nodes-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
  .node {
    padding: 14px 12px; border-radius: 12px; background: #0f172a; border: 2px solid #263040;
    transition: all 0.25s ease;
  }
  .node.active { border-color: #38bdf8; box-shadow: 0 0 22px rgba(56, 189, 248, 0.25); background: #112236; }
  .node.done { border-color: #34d399; background: #0d2420; }
  .node-tag { font-family: "JetBrains Mono", monospace; font-size: 10.5px; color: #94a3b8; margin-bottom: 4px; }
  .node-title { font-weight: 800; font-size: 14px; margin-bottom: 4px; }
  .node-sub { font-size: 11.5px; color: #94a3b8; }
  .state-bar {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 16px; border-radius: 10px; background: #0f172a; border: 1px solid #334155;
    font-family: "JetBrains Mono", monospace; font-size: 13px;
  }
  .badge-state { padding: 4px 10px; border-radius: 6px; font-weight: 800; background: #1e293b; color: #38bdf8; }
  .badge-state.PUBLISHED { background: rgba(52, 211, 153, 0.2); color: #34d399; }
  .badge-state.AWAITING_APPROVAL { background: rgba(251, 191, 36, 0.2); color: #fbbf24; }
  pre.json-log {
    flex: 1; margin: 0; padding: 14px; border-radius: 10px; background: #090d13;
    border: 1px solid #263040; color: #a5f3fc; font-family: "JetBrains Mono", monospace;
    font-size: 12px; line-height: 1.5; overflow: auto;
  }
</style>
</head>
<body>
  <header>
    <div class="brand"><span class="dot"></span> @LocalAgentDemoBot + Self-Hosted n8n HITL Console</div>
    <div style="display:flex;gap:10px;">
      <span class="pill">PORTS OPEN: 0 (getUpdates)</span>
      <span class="pill">BRIDGE: host.docker.internal:8787</span>
    </div>
  </header>
  <main>
    <section class="panel">
      <div class="panel-head">
        <span>Telegram Bot (Sanitized Chat)</span>
        <span style="color:#34d399;font-family:monospace;">ALLOWLIST OK</span>
      </div>
      <div id="chat" class="chat-body">
        <div class="msg bot">Ready behind home NAT. Send notes/clips to collect, then tap <b>Build Draft</b>.</div>
      </div>
      <div class="chat-actions">
        <button id="btn-note1" class="act-btn">+ Note 1</button>
        <button id="btn-note2" class="act-btn">+ Note 2</button>
        <button id="btn-build" class="act-btn primary">Build Draft</button>
        <button id="btn-revise" class="act-btn">Send Edit Feedback</button>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <span>Sanitized n8n Workflow Canvas &amp; Host Bridge Inspector</span>
        <span style="color:#818cf8;font-family:monospace;">N8N_CUSTOM_EXTENSIONS</span>
      </div>
      <div class="canvas-body">
        <div class="nodes-row">
          <div id="n-poller" class="node active">
            <div class="node-tag">01 / LONG POLL</div>
            <div class="node-title">Telegram Poller</div>
            <div class="node-sub">getUpdates + allowlist</div>
          </div>
          <div id="n-router" class="node">
            <div class="node-tag">02 / ROUTER</div>
            <div class="node-title">HITL State Switch</div>
            <div class="node-sub">4-state lifecycle</div>
          </div>
          <div id="n-agy" class="node">
            <div class="node-tag">03 / CUSTOM NODE</div>
            <div class="node-title">AGY Agent Node</div>
            <div class="node-sub">POST /run + JSON Schema</div>
          </div>
          <div id="n-publish" class="node">
            <div class="node-tag">04 / WYSIWYG</div>
            <div class="node-title">SHA-256 Publish</div>
            <div class="node-sub">Exact approved bytes</div>
          </div>
        </div>

        <div class="state-bar">
          <div>STATE: <span id="state-badge" class="badge-state">COLLECTING</span></div>
          <div>CONV ID: <span id="conv-id" style="color:#f8fafc;">(none)</span></div>
          <div>SHA-256: <span id="sha-short" style="color:#34d399;">(none)</span></div>
        </div>

        <pre id="json-log" class="json-log">{
  "bridge": "http://host.docker.internal:8787/run",
  "auth": "Bearer timingSafeEqual (docker0 only)",
  "queue": "Single-lane FIFO",
  "status": "Waiting for Telegram inbox items..."
}</pre>
      </div>
    </section>
  </main>

<script>
const chat = document.getElementById('chat');
const stateBadge = document.getElementById('state-badge');
const convIdEl = document.getElementById('conv-id');
const shaEl = document.getElementById('sha-short');
const jsonLog = document.getElementById('json-log');
let latestSha = null;

function setNodes(activeId, doneIds = []) {
  ['n-poller','n-router','n-agy','n-publish'].forEach(id => {
    const el = document.getElementById(id);
    el.classList.remove('active','done');
    if (doneIds.includes(id)) el.classList.add('done');
    if (id === activeId) el.classList.add('active');
  });
}

function addMsg(role, html) {
  const div = document.createElement('div');
  div.className = 'msg ' + role;
  div.innerHTML = html;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
}

function updateInspector(state, convId, sha, payload) {
  stateBadge.textContent = state;
  stateBadge.className = 'badge-state ' + state;
  convIdEl.textContent = convId || '(none)';
  shaEl.textContent = sha ? sha.slice(0, 12) : '(none)';
  jsonLog.textContent = JSON.stringify(payload, null, 2);
}

async function api(path, body = {}) {
  const r = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return r.json();
}

document.getElementById('btn-note1').onclick = async () => {
  addMsg('user', 'Idea: Demo zero-port n8n + Telegram AI server [clip-01.mp4]');
  setNodes('n-router', ['n-poller']);
  const data = await api('/api/collect', { text: 'Demo zero-port n8n + Telegram AI server', mediaRef: 'clip-01.mp4' });
  updateInspector(data.state, data.conversationId, null, data);
};

document.getElementById('btn-note2').onclick = async () => {
  addMsg('user', 'Include custom AGY node & SHA-256 WYSIWYG publish lock');
  const data = await api('/api/collect', { text: 'Include custom AGY node & SHA-256 WYSIWYG publish lock' });
  updateInspector(data.state, data.conversationId, null, data);
};

function renderPreview(staged) {
  latestSha = staged.sha256;
  const card = '<b>Preview Ready (Rev ' + staged.revision + ')</b>' +
    '<div class="preview-card">' + staged.title + '<br>' + staged.caption + '<br>SHA-256: ' + staged.sha256.slice(0, 16) + '...</div>' +
    '<div class="inline-kb">' +
    '<button class="kb-btn post" data-action="post">Post</button>' +
    '<button class="kb-btn edit" data-action="edit">Edit</button>' +
    '<button class="kb-btn discard" data-action="discard">Discard</button>' +
    '</div>';
  addMsg('bot', card);
  chat.querySelectorAll('.kb-btn.post').forEach(b => b.onclick = doPublish);
  chat.querySelectorAll('.kb-btn.edit').forEach(b => b.onclick = () => {
    addMsg('bot', 'Paused in <b>REVISING</b>. Reply with edit instructions (conversationId locked).');
  });
}

document.getElementById('btn-build').onclick = async () => {
  setNodes('n-agy', ['n-poller','n-router']);
  addMsg('user', '/build (Balanced / Medium)');
  const data = await api('/api/build');
  updateInspector(data.state, data.conversationId, data.staged.sha256, data.staged);
  renderPreview(data.staged);
};

document.getElementById('btn-revise').onclick = async () => {
  setNodes('n-agy', ['n-poller','n-router']);
  addMsg('user', 'Edit: Tighten opening hook to 8s and highlight zero open ports');
  const data = await api('/api/revise', { instruction: 'Tighten opening hook to 8s and highlight zero open ports' });
  updateInspector(data.state, data.conversationId, data.staged.sha256, {
    resumedConversationId: data.conversationId,
    ...data.staged,
  });
  renderPreview(data.staged);
};

async function doPublish() {
  setNodes('n-publish', ['n-poller','n-router','n-agy']);
  const data = await api('/api/publish', { expectedSha256: latestSha });
  updateInspector('PUBLISHED', data.conversationId, data.sha256, { wysiwygVerified: true, ...data });
  addMsg('bot', '<span style="color:#34d399;font-weight:700;">PUBLISHED (WYSIWYG Verified)</span><br>Exact artifact: <code>' + data.artifactPath + '</code>');
}
</script>
</body>
</html>`;

async function start() {
  const bridge = createBridgeServer({ bearerToken: DEMO_TOKEN });
  await new Promise((resolve) => bridge.listen(0, '127.0.0.1', resolve));
  const bridgePort = bridge.address().port;
  const hitl = new HitlJobController({
    bridgeUrl: `http://127.0.0.1:${bridgePort}`,
    bearerToken: DEMO_TOKEN,
  });

  const readJson = (req) => new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => { raw += c.toString('utf8'); });
    req.on('end', () => resolve(raw ? JSON.parse(raw) : {}));
  });

  const server = http.createServer(async (req, res) => {
    if (req.method === 'GET' && req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(HTML);
    }
    try {
      const body = req.method === 'POST' ? await readJson(req) : {};
      let out = null;
      if (req.url === '/api/collect') {
        out = hitl.collectMessage(DEMO_CHAT_ID, body);
      } else if (req.url === '/api/build') {
        const built = await hitl.triggerBuild(DEMO_CHAT_ID, { modelPreset: 'balanced', effort: 'medium' });
        out = built.job;
      } else if (req.url === '/api/revise') {
        out = await hitl.requestRevision(DEMO_CHAT_ID, body.instruction || 'Tighten hook', { modelPreset: 'deep', effort: 'high' });
      } else if (req.url === '/api/publish') {
        out = hitl.approveAndPublish(DEMO_CHAT_ID, body.expectedSha256);
      } else {
        res.writeHead(404).end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(out));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
  });

  server.listen(PORT, '127.0.0.1', () => {
    console.log(`[demo-ui] Running at http://127.0.0.1:${PORT} (bridge on :${bridgePort})`);
  });
}

start();

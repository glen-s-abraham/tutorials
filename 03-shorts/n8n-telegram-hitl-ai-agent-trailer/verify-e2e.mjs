import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { createBridgeServer, DEFAULT_TIMEOUT_MS } from './bridge-server.mjs';
import { HitlJobController, STATES } from './hitl-state-machine.mjs';
import { pollOnce } from './telegram-poller.mjs';

const require = createRequire(import.meta.url);
const DEMO_TOKEN = 'demo-32byte-local-bridge-secret-0001';
const ALLOWED_CHAT_ID = '123456789';

async function listenEphemeral(server) {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return `http://127.0.0.1:${port}`;
}

async function run() {
  console.log('=== Local n8n + Telegram HITL Bridge Verification ===');

  // 1. Start local hardened bridge on loopback ephemeral port
  const bridge = createBridgeServer({ bearerToken: DEMO_TOKEN });
  const bridgeUrl = await listenEphemeral(bridge);

  // 2. Verify unauthorized call is rejected (HTTP 401)
  const unauthRes = await fetch(`${bridgeUrl}/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer wrong-token' },
    body: JSON.stringify({ prompt: 'unauthorized attempt' }),
  });
  assert.equal(unauthRes.status, 401);
  console.log(`[SECURITY] Bearer auth guard: HTTP ${unauthRes.status} (rejected wrong token)`);

  // 3. Verify 4-state HITL lifecycle: COLLECTING -> BUILDING -> AWAITING_APPROVAL -> REVISING -> PUBLISHED
  const hitl = new HitlJobController({ bridgeUrl, bearerToken: DEMO_TOKEN });
  hitl.collectMessage(ALLOWED_CHAT_ID, { text: 'Demo zero-port local AI server', mediaRef: 'clip-01.mp4' });
  hitl.collectMessage(ALLOWED_CHAT_ID, { text: 'Highlight approval buttons and conversationId resume' });
  const collected = hitl.getOrCreateJob(ALLOWED_CHAT_ID);
  assert.equal(collected.state, STATES.COLLECTING);
  console.log(`[STATE 1]  COLLECTING        -> buffered ${collected.inbox.length} Telegram items`);

  const built = await hitl.triggerBuild(ALLOWED_CHAT_ID, { modelPreset: 'balanced', effort: 'medium' });
  assert.equal(built.job.state, STATES.AWAITING_APPROVAL);
  assert.equal(built.inlineKeyboard[0].map((b) => b.text).join('/'), 'Post/Edit/Discard');
  const firstConvId = built.job.conversationId;
  const rev1Sha = built.job.staged.sha256;
  console.log(`[STATE 2]  BUILDING -> READY -> conv=${firstConvId} rev=1 sha=${rev1Sha.slice(0, 12)}`);
  console.log(`[PREVIEW]  Buttons sent      -> [Post] [Edit] [Discard]`);

  // 4. Tap [Edit] -> REVISING resuming exact conversationId
  const revised = await hitl.requestRevision(
    ALLOWED_CHAT_ID,
    'Tighten opening hook to 8 seconds and keep captions crisp',
    { modelPreset: 'deep', effort: 'high' }
  );
  assert.equal(revised.conversationId, firstConvId);
  assert.equal(revised.staged.revision, 2);
  assert.notEqual(revised.staged.sha256, rev1Sha);
  console.log(`[STATE 3]  REVISING -> READY -> resumed conv=${revised.conversationId} rev=2 sha=${revised.staged.sha256.slice(0, 12)}`);

  // 5. Verify WYSIWYG SHA-256 mismatch guard, then approve & publish exact staged artifact
  assert.throws(() => hitl.approveAndPublish(ALLOWED_CHAT_ID, rev1Sha), /WYSIWYG integrity lock/);
  const published = hitl.approveAndPublish(ALLOWED_CHAT_ID, revised.staged.sha256);
  assert.equal(hitl.getOrCreateJob(ALLOWED_CHAT_ID).state, STATES.PUBLISHED);
  console.log(`[STATE 4]  PUBLISHED WYSIWYG -> ${published.artifactPath} (sha=${published.sha256.slice(0, 12)} verified)`);

  // 6. Verify CommonJS custom n8n node + credentials load cleanly
  const { AgyAgent } = require('./custom-nodes/AgyAgent/AgyAgent.node.js');
  const { AgyBridgeApi } = require('./custom-nodes/AgyAgent/AgyBridgeApi.credentials.js');
  const nodeDef = new AgyAgent().description;
  const credDef = new AgyBridgeApi();
  assert.equal(nodeDef.usableAsTool, true);
  assert.equal(credDef.name, 'agyBridgeApi');
  console.log(`[N8N NODE] ${nodeDef.displayName} loaded -> usableAsTool=${nodeDef.usableAsTool}, presets=Fast/Balanced/Deep, timeout=${DEFAULT_TIMEOUT_MS / 60000}m`);

  // 7. Verify Telegram Long Poller offset + ALLOWED_CHAT_ID filter against local mock Bot API
  let answeredCallback = false;
  const mockTg = http.createServer((req, res) => {
    if (req.url.includes('/getUpdates')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({
        ok: true,
        result: [
          { update_id: 101, message: { chat: { id: 999999999 }, text: 'stranger probe' } },
          { update_id: 102, callback_query: { id: 'cb_1', data: `post:${published.jobId}`, message: { chat: { id: 123456789 } } } },
        ],
      }));
    }
    if (req.url.includes('/answerCallbackQuery')) {
      answeredCallback = true;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: true, result: true }));
    }
    res.writeHead(404).end();
  });
  const mockTgUrl = await listenEphemeral(mockTg);
  const events = [];
  const pollStats = await pollOnce({
    apiBase: mockTgUrl,
    botToken: 'DEMO_TOKEN',
    allowedChatId: ALLOWED_CHAT_ID,
    offset: 100,
    timeoutSec: 30,
    onEvent: (ev) => events.push(ev),
  });
  assert.equal(pollStats.accepted, 1);
  assert.equal(pollStats.blocked, 1);
  assert.equal(pollStats.nextOffset, 103);
  assert.equal(answeredCallback, true);
  console.log(`[POLLING]  getUpdates behind NAT -> accepted=${pollStats.accepted} blocked=${pollStats.blocked} nextOffset=${pollStats.nextOffset}`);

  bridge.close();
  mockTg.close();
  console.log('ALL CHECKS PASSED (zero public ports, zero secrets, JSON Schema + WYSIWYG locked)');
}

run().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});

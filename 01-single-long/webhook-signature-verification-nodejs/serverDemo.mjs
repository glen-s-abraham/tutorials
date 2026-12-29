import assert from 'node:assert/strict';
import http from 'node:http';
import {
  ReplayGuard,
  signWebhookPayload,
  verifyWebhookRequest,
} from './webhookVerifier.mjs';

const WEBHOOK_SECRET = 'whsec_live_billing_demo_9f8e7d6c5b4a';
const BASE_NOW_SEC = 1798531200;
const TOLERANCE_SEC = 300;

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function createBillingServer(replayGuard) {
  return http.createServer(async (req, res) => {
    if (req.method !== 'POST' || req.url !== '/webhooks/billing') {
      res.writeHead(404, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: false, reason: 'NOT_FOUND' }));
      return;
    }

    const rawBody = await readRawBody(req);
    const verdict = verifyWebhookRequest({
      secret: WEBHOOK_SECRET,
      signatureHeader: req.headers['x-webhook-signature'],
      timestampHeader: req.headers['x-webhook-timestamp'],
      eventId: req.headers['x-webhook-id'],
      rawBody,
      nowSec: BASE_NOW_SEC,
      toleranceSec: TOLERANCE_SEC,
      replayGuard,
    });

    if (!verdict.ok) {
      res.writeHead(verdict.status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(verdict));
      return;
    }

    const event = JSON.parse(rawBody.toString('utf8'));
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        reason: 'ACCEPTED',
        eventId: verdict.eventId,
        type: event.type,
        amountCents: event.amountCents,
      })
    );
  });
}

async function sendWebhook(port, { body, signature, timestamp, eventId }) {
  const response = await fetch(`http://127.0.0.1:${port}/webhooks/billing`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-webhook-signature': signature,
      'x-webhook-timestamp': String(timestamp),
      'x-webhook-id': eventId,
    },
    body,
  });
  const data = await response.json();
  return { status: response.status, data };
}

async function main() {
  const replayGuard = new ReplayGuard(TOLERANCE_SEC);
  const server = createBillingServer(replayGuard);

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  const validBody = JSON.stringify({
    type: 'invoice.paid',
    orderId: 'ord_4821',
    amountCents: 4900,
  });
  const validSig = signWebhookPayload(WEBHOOK_SECRET, BASE_NOW_SEC, validBody);
  const tamperedBody = JSON.stringify({
    type: 'invoice.paid',
    orderId: 'ord_4821',
    amountCents: 100,
  });
  const spoofedSig = signWebhookPayload('whsec_attacker_guess', BASE_NOW_SEC, validBody);
  const staleTs = BASE_NOW_SEC - 720;
  const staleSig = signWebhookPayload(WEBHOOK_SECRET, staleTs, validBody);

  const scenarios = [
    {
      name: '1. Valid signed webhook',
      req: { body: validBody, signature: validSig, timestamp: BASE_NOW_SEC, eventId: 'evt_901' },
      expectedStatus: 200,
      expectedReason: 'ACCEPTED',
    },
    {
      name: '2. Tampered amount body',
      req: { body: tamperedBody, signature: validSig, timestamp: BASE_NOW_SEC, eventId: 'evt_902' },
      expectedStatus: 401,
      expectedReason: 'INVALID_SIGNATURE',
    },
    {
      name: '3. Spoofed secret key  ',
      req: { body: validBody, signature: spoofedSig, timestamp: BASE_NOW_SEC, eventId: 'evt_903' },
      expectedStatus: 401,
      expectedReason: 'INVALID_SIGNATURE',
    },
    {
      name: '4. Stale timestamp 12m ',
      req: { body: validBody, signature: staleSig, timestamp: staleTs, eventId: 'evt_904' },
      expectedStatus: 401,
      expectedReason: 'TIMESTAMP_OUT_OF_WINDOW',
    },
    {
      name: '5. Replayed valid evt  ',
      req: { body: validBody, signature: validSig, timestamp: BASE_NOW_SEC, eventId: 'evt_901' },
      expectedStatus: 409,
      expectedReason: 'REPLAY_DETECTED',
    },
  ];

  console.log('=== Billing Webhook Security Verification (Node.js 22) ===\n');
  for (const s of scenarios) {
    const res = await sendWebhook(port, s.req);
    assert.equal(res.status, s.expectedStatus);
    assert.equal(res.data.reason, s.expectedReason);
    const badge = res.status === 200 ? 'PASS' : 'BLOCK';
    console.log(`[${badge}] ${s.name} -> HTTP ${res.status} (${res.data.reason})`);
  }

  console.log('\nAll 5 webhook security scenarios verified cleanly.');
  await new Promise((resolve) => server.close(resolve));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {
  TELEGRAM_MAX_FILE_BYTES,
  pollOnce,
  readState,
  telegramCall,
} from './poller.mjs';

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch (err) { reject(err); }
    });
    req.on('error', reject);
  });
}

async function runVerification() {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tg-poller-verify-'));
  const stateFile = path.join(tmpRoot, 'state.json');
  const downloadDir = path.join(tmpRoot, 'downloads');

  const botToken = '123456:EXAMPLE_TOKEN';
  const ownerChatId = '100000001';
  const strangerChatId = '999999999';

  const events = {
    webhookDeleted: false,
    answeredCallbacks: [],
    forwardedToN8n: [],
    getUpdatesRequests: [],
  };

  // Simulated Telegram update queue across two polls (with a simulated restart)
  const queuedUpdates = [
    {
      update_id: 5001,
      message: { message_id: 1, chat: { id: Number(ownerChatId) }, text: '/start' },
    },
    {
      update_id: 5002,
      message: { message_id: 2, chat: { id: Number(strangerChatId) }, text: '/run wipe' },
    },
    {
      update_id: 5003,
      message: { message_id: 3, chat: { id: Number(ownerChatId) }, text: '/status api' },
    },
    {
      update_id: 5004,
      callback_query: {
        id: 'cbq_8842',
        from: { id: Number(ownerChatId) },
        message: { message_id: 4, chat: { id: Number(ownerChatId) } },
        data: 'action:health',
      },
    },
    {
      update_id: 5005,
      message: {
        message_id: 5,
        chat: { id: Number(ownerChatId) },
        caption: 'Server rack photo',
        photo: [{ file_id: 'photo_small', file_size: 4096 }, { file_id: 'photo_hd', file_size: 16 }],
      },
    },
    {
      update_id: 5006,
      message: {
        message_id: 6,
        chat: { id: Number(ownerChatId) },
        video: { file_id: 'video_huge', file_size: TELEGRAM_MAX_FILE_BYTES + 1024 },
      },
    },
  ];

  // 1. Mock Telegram Bot API server (100% offline inside Docker --network none)
  const tgServer = http.createServer(async (req, res) => {
    if (req.url === `/file/bot${botToken}/photos/rack.jpg`) {
      res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
      res.end(Buffer.from('FAKE_JPEG_HEADER'));
      return;
    }

    const body = await readJsonBody(req);
    const method = req.url.split('/').pop();
    res.setHeader('Content-Type', 'application/json');

    if (method === 'deleteWebhook') {
      events.webhookDeleted = true;
      res.end(JSON.stringify({ ok: true, result: true }));
      return;
    }

    if (method === 'getUpdates') {
      events.getUpdatesRequests.push(body);
      const offset = Number(body.offset || 0);
      const batch = queuedUpdates.filter((u) => u.update_id >= offset);
      res.end(JSON.stringify({ ok: true, result: batch }));
      return;
    }

    if (method === 'answerCallbackQuery') {
      events.answeredCallbacks.push(body.callback_query_id);
      res.end(JSON.stringify({ ok: true, result: true }));
      return;
    }

    if (method === 'getFile') {
      res.end(JSON.stringify({
        ok: true,
        result: {
          file_id: body.file_id,
          file_unique_id: 'uniq_rack01',
          file_size: 16,
          file_path: 'photos/rack.jpg',
        },
      }));
      return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({ ok: false, error_code: 404, description: 'Unknown method' }));
  });

  // 2. Mock local n8n Webhook server (Respond: Immediately / onReceived)
  const n8nServer = http.createServer(async (req, res) => {
    const body = await readJsonBody(req);
    events.forwardedToN8n.push(body);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: 'Workflow was started' }));
  });

  await new Promise((r) => tgServer.listen(0, '127.0.0.1', r));
  await new Promise((r) => n8nServer.listen(0, '127.0.0.1', r));

  try {
    const tgPort = tgServer.address().port;
    const n8nPort = n8nServer.address().port;

    const cfg = {
      botToken,
      apiBase: `http://127.0.0.1:${tgPort}`,
      n8nWebhookUrl: `http://127.0.0.1:${n8nPort}/webhook/telegram-in`,
      allowedChatId: null,
      pollTimeoutSec: 25,
      retryDelayMs: 500,
      stateFile,
      downloadDir,
    };

    console.log('=== Local n8n + Telegram Long-Poller Verification ===');

    // Step A: Startup deleteWebhook (prevents HTTP 409 Conflict)
    await telegramCall(cfg, 'deleteWebhook', { drop_pending_updates: false });
    assert.equal(events.webhookDeleted, true);
    console.log('[PASS] deleteWebhook cleared stale webhook (prevents HTTP 409 Conflict)');

    // Step B: First poll processes all 6 queued updates
    const state1 = readState(stateFile);
    const results1 = await pollOnce(cfg, state1);

    assert.equal(events.getUpdatesRequests[0].timeout, 25);
    assert.deepEqual(events.getUpdatesRequests[0].allowed_updates, ['message', 'callback_query']);

    // Auto-paired on first /start (chat_id=100000001) & blocked stranger (999999999)
    const ignored = results1.find((r) => r.status === 'ignored_unauthorized');
    assert.equal(ignored.chatId, strangerChatId);
    console.log(`[PASS] Auto-paired owner chat_id=${ownerChatId}; blocked unauthorized chat_id=${strangerChatId}`);

    // Callback query answered to clear Telegram's loading spinner
    assert.deepEqual(events.answeredCallbacks, ['cbq_8842']);
    console.log('[PASS] callback_query answered via answerCallbackQuery (spinner cleared)');

    // Media download + 20 MB limit guard
    const photoEvt = events.forwardedToN8n.find((e) => e.mediaKind === 'photo');
    assert.equal(photoEvt.media.skipped, false);
    assert.equal(fs.existsSync(photoEvt.media.localPath), true);
    const videoEvt = events.forwardedToN8n.find((e) => e.mediaKind === 'video');
    assert.equal(videoEvt.media.skipped, true);
    assert.equal(videoEvt.media.reason, 'exceeds_20mb_bot_api_limit');
    console.log(`[PASS] Photo downloaded (${photoEvt.media.bytes}B); >20MB video safely skipped`);

    // Atomic state.json persisted offset = 5007
    const persisted = readState(stateFile);
    assert.equal(persisted.offset, 5007);
    assert.equal(persisted.allowedChatId, ownerChatId);
    console.log(`[PASS] Atomic state.json persisted offset=${persisted.offset} (.tmp -> renameSync)`);

    // Step C: Simulate poller restart -> reload state.json -> zero duplicate dispatches!
    const restartedState = readState(stateFile);
    const results2 = await pollOnce(cfg, restartedState);
    assert.equal(results2.length, 0);
    assert.equal(events.forwardedToN8n.length, 5);
    console.log(`[PASS] Simulated restart resumed at offset=${restartedState.offset} (0 duplicate webhooks)`);

    console.log('\nForwarded n8n webhook summary:');
    for (const evt of events.forwardedToN8n) {
      const detail = evt.command || evt.data || evt.mediaKind || evt.text;
      console.log(`  - update=${evt.updateId} type=${evt.type} detail=${detail}`);
    }
    console.log('\nALL 6 POLLER & WEBHOOK CHECKS PASSED.');
  } finally {
    tgServer.close();
    n8nServer.close();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

runVerification().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});

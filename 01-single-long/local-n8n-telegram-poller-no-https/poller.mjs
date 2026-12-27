#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const TELEGRAM_MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB Bot API limit

export function loadDotEnv(envPath = '.env') {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!(key in process.env)) process.env[key] = val;
  }
}

export function readState(stateFile) {
  if (!fs.existsSync(stateFile)) {
    return { offset: 0, allowedChatId: null };
  }
  const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
  return {
    offset: Number(parsed.offset || 0),
    allowedChatId: parsed.allowedChatId ? String(parsed.allowedChatId) : null,
  };
}

export function saveStateAtomic(stateFile, state) {
  fs.mkdirSync(path.dirname(path.resolve(stateFile)), { recursive: true });
  const tmpFile = `${stateFile}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2) + '\n', 'utf8');
  fs.renameSync(tmpFile, stateFile);
}

export async function telegramCall(cfg, method, payload = {}) {
  const url = `${cfg.apiBase}/bot${cfg.botToken}/${method}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout((cfg.pollTimeoutSec + 15) * 1000),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    const code = data.error_code || res.status;
    throw new Error(`Telegram ${method} failed (${code}): ${data.description}`);
  }
  return data.result;
}

export async function downloadTelegramFile(cfg, fileId, expectedSize = 0) {
  if (expectedSize > TELEGRAM_MAX_FILE_BYTES) {
    return { skipped: true, reason: 'exceeds_20mb_bot_api_limit', expectedSize };
  }
  const meta = await telegramCall(cfg, 'getFile', { file_id: fileId });
  if ((meta.file_size || 0) > TELEGRAM_MAX_FILE_BYTES) {
    return { skipped: true, reason: 'exceeds_20mb_bot_api_limit' };
  }
  const fileUrl = `${cfg.apiBase}/file/bot${cfg.botToken}/${meta.file_path}`;
  const res = await fetch(fileUrl, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`File download HTTP ${res.status}`);

  const bytes = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(cfg.downloadDir, { recursive: true });
  const safeName = `${meta.file_unique_id || Date.now()}_${path.basename(meta.file_path)}`;
  const localPath = path.join(cfg.downloadDir, safeName);
  fs.writeFileSync(localPath, bytes);
  return { skipped: false, localPath, bytes: bytes.length };
}

export async function parseUpdate(cfg, update) {
  if (update.callback_query) {
    const cb = update.callback_query;
    const chatId = String(cb.message?.chat?.id ?? cb.from?.id ?? '');
    await telegramCall(cfg, 'answerCallbackQuery', {
      callback_query_id: cb.id,
      text: 'Received',
    });
    return {
      updateId: update.update_id,
      chatId,
      type: 'callback',
      data: cb.data || '',
      messageId: cb.message?.message_id ?? null,
    };
  }

  const msg = update.message;
  if (!msg) return null;
  const chatId = String(msg.chat.id);
  const text = (msg.text || msg.caption || '').trim();

  if (text.startsWith('/')) {
    const [cmdToken, ...rest] = text.split(/\s+/);
    return {
      updateId: update.update_id,
      chatId,
      type: 'command',
      command: cmdToken.split('@')[0].toLowerCase(),
      args: rest.join(' '),
      text,
    };
  }

  if (Array.isArray(msg.photo) && msg.photo.length > 0) {
    const largest = msg.photo[msg.photo.length - 1];
    const media = await downloadTelegramFile(cfg, largest.file_id, largest.file_size);
    return { updateId: update.update_id, chatId, type: 'media', mediaKind: 'photo', text, media };
  }

  if (msg.video) {
    const media = await downloadTelegramFile(cfg, msg.video.file_id, msg.video.file_size);
    return { updateId: update.update_id, chatId, type: 'media', mediaKind: 'video', text, media };
  }

  return { updateId: update.update_id, chatId, type: 'text', text };
}

export async function forwardToN8n(cfg, payload) {
  const res = await fetch(cfg.n8nWebhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    throw new Error(`n8n webhook HTTP ${res.status}: ${await res.text()}`);
  }
  return res.json().catch(() => ({ ok: true }));
}

export async function processUpdate(cfg, state, update) {
  // 1. Persist offset = update_id + 1 atomically BEFORE dispatching
  state.offset = update.update_id + 1;
  saveStateAtomic(cfg.stateFile, state);

  const rawChatId = String(
    update.message?.chat?.id ?? update.callback_query?.message?.chat?.id ?? ''
  );
  const rawText = (update.message?.text || '').trim();

  // 2. Auto-pair on first /start if no ALLOWED_CHAT_ID is locked yet
  if (!state.allowedChatId && rawChatId && rawText.startsWith('/start')) {
    state.allowedChatId = rawChatId;
    saveStateAtomic(cfg.stateFile, state);
  }

  // 3. Enforce strict single-owner chat_id lock
  if (!state.allowedChatId || rawChatId !== state.allowedChatId) {
    return { status: 'ignored_unauthorized', chatId: rawChatId, offset: state.offset };
  }

  const parsed = await parseUpdate(cfg, update);
  if (!parsed) return { status: 'skipped_empty', offset: state.offset };

  const webhookReply = await forwardToN8n(cfg, parsed);
  return { status: 'forwarded', payload: parsed, webhookReply, offset: state.offset };
}

export async function pollOnce(cfg, state) {
  const updates = await telegramCall(cfg, 'getUpdates', {
    offset: state.offset,
    timeout: cfg.pollTimeoutSec,
    allowed_updates: ['message', 'callback_query'],
  });
  const results = [];
  for (const update of updates) {
    results.push(await processUpdate(cfg, state, update));
  }
  return results;
}

export async function startPoller(cfg) {
  // Clear any stale webhook to prevent HTTP 409 Conflict on getUpdates
  await telegramCall(cfg, 'deleteWebhook', { drop_pending_updates: false });
  const state = readState(cfg.stateFile);
  if (cfg.allowedChatId && !state.allowedChatId) {
    state.allowedChatId = String(cfg.allowedChatId);
    saveStateAtomic(cfg.stateFile, state);
  }

  console.log(`[poller] Ready (offset=${state.offset}, webhook=${cfg.n8nWebhookUrl})`);
  let backoffMs = cfg.retryDelayMs;

  while (true) {
    try {
      await pollOnce(cfg, state);
      backoffMs = cfg.retryDelayMs;
    } catch (err) {
      console.error(`[poller] Error: ${err.message} (retry in ${backoffMs}ms)`);
      await new Promise((r) => setTimeout(r, backoffMs));
      backoffMs = Math.min(backoffMs * 2, 30_000);
    }
  }
}

export function configFromEnv() {
  loadDotEnv();
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) throw new Error('Missing TELEGRAM_BOT_TOKEN in environment or .env');
  return {
    botToken,
    apiBase: (process.env.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(/\/$/, ''),
    n8nWebhookUrl: process.env.N8N_WEBHOOK_URL || 'http://127.0.0.1:5678/webhook/telegram-in',
    allowedChatId: process.env.ALLOWED_CHAT_ID || null,
    pollTimeoutSec: Number(process.env.POLL_TIMEOUT_SEC || 25),
    retryDelayMs: Number(process.env.RETRY_DELAY_MS || 3000),
    stateFile: process.env.STATE_FILE || './state.json',
    downloadDir: process.env.DOWNLOAD_DIR || './downloads',
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  startPoller(configFromEnv()).catch((err) => {
    console.error(`[poller] Fatal: ${err.message}`);
    process.exit(1);
  });
}

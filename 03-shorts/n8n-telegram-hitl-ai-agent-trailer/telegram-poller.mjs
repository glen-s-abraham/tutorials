import { fileURLToPath } from 'node:url';

export function extractChatId(update) {
  return String(
    update?.message?.chat?.id ??
    update?.callback_query?.message?.chat?.id ??
    ''
  );
}

export function isAuthorizedUpdate(update, allowedChatId) {
  if (!allowedChatId) return false;
  return extractChatId(update) === String(allowedChatId);
}

export function normalizeTelegramUpdate(update) {
  if (update.callback_query) {
    const cb = update.callback_query;
    const [action, jobId] = String(cb.data || '').split(':');
    return {
      kind: 'callback',
      updateId: update.update_id,
      callbackQueryId: cb.id,
      chatId: String(cb.message?.chat?.id || ''),
      action: action || 'unknown',
      jobId: jobId || null,
    };
  }
  const msg = update.message || {};
  return {
    kind: 'message',
    updateId: update.update_id,
    chatId: String(msg.chat?.id || ''),
    text: msg.text || msg.caption || '',
    hasMedia: Boolean(msg.photo || msg.video || msg.document),
  };
}

export async function pollOnce({
  apiBase,
  botToken,
  allowedChatId,
  offset = 0,
  timeoutSec = 30,
  onEvent,
}) {
  const url = `${apiBase.replace(/\/$/, '')}/bot${botToken}/getUpdates?offset=${offset}&timeout=${timeoutSec}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Telegram getUpdates failed with HTTP ${res.status}`);
  const body = await res.json();
  if (!body.ok || !Array.isArray(body.result)) {
    throw new Error(`Telegram API returned error: ${body.description || 'unknown'}`);
  }

  let nextOffset = offset;
  let accepted = 0;
  let blocked = 0;

  for (const update of body.result) {
    nextOffset = Math.max(nextOffset, Number(update.update_id) + 1);
    if (!isAuthorizedUpdate(update, allowedChatId)) {
      blocked += 1;
      continue;
    }

    const event = normalizeTelegramUpdate(update);
    if (event.kind === 'callback' && event.callbackQueryId) {
      await fetch(`${apiBase.replace(/\/$/, '')}/bot${botToken}/answerCallbackQuery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callback_query_id: event.callbackQueryId, text: `Action: ${event.action}` }),
      });
    }
    if (typeof onEvent === 'function') {
      await onEvent(event);
    }
    accepted += 1;
  }

  return { nextOffset, accepted, blocked };
}

async function runLoop() {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const allowedChatId = process.env.ALLOWED_CHAT_ID;
  const webhookUrl = process.env.N8N_WEBHOOK_URL || 'http://127.0.0.1:5678/webhook/telegram-inbox';
  const apiBase = process.env.TELEGRAM_API_BASE || 'https://api.telegram.org';
  const timeoutSec = Number(process.env.TELEGRAM_POLL_TIMEOUT_SEC || 30);

  if (!botToken || !allowedChatId) {
    throw new Error('Set TELEGRAM_BOT_TOKEN and ALLOWED_CHAT_ID before starting the poller.');
  }

  let offset = 0;
  console.log(`[poller] Long-polling Telegram behind NAT -> forwarding to ${webhookUrl}`);
  while (true) {
    try {
      const { nextOffset } = await pollOnce({
        apiBase,
        botToken,
        allowedChatId,
        offset,
        timeoutSec,
        onEvent: async (event) => {
          await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(event),
          });
        },
      });
      offset = nextOffset;
    } catch (err) {
      console.error(`[poller] Retrying after error: ${err.message}`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

const isMain = process.argv[1] && process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  runLoop().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

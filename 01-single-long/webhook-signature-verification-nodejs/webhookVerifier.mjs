import crypto from 'node:crypto';

const HEX_SHA256_RE = /^[a-f0-9]{64}$/i;

export function signWebhookPayload(secret, timestampSec, rawBody) {
  const payload = Buffer.isBuffer(rawBody)
    ? rawBody.toString('utf8')
    : String(rawBody);
  const signedMessage = `${timestampSec}.${payload}`;
  const digest = crypto
    .createHmac('sha256', secret)
    .update(signedMessage, 'utf8')
    .digest('hex');
  return `sha256=${digest}`;
}

export class ReplayGuard {
  constructor(ttlSec = 300) {
    this.ttlSec = ttlSec;
    this.seenEvents = new Map();
  }

  prune(nowSec) {
    for (const [id, expiresAt] of this.seenEvents.entries()) {
      if (expiresAt <= nowSec) {
        this.seenEvents.delete(id);
      }
    }
  }

  hasSeenOrRecord(eventId, nowSec) {
    this.prune(nowSec);
    if (this.seenEvents.has(eventId)) {
      return true;
    }
    this.seenEvents.set(eventId, nowSec + this.ttlSec);
    return false;
  }
}

export function verifyWebhookRequest({
  secret,
  signatureHeader,
  timestampHeader,
  eventId,
  rawBody,
  nowSec = Math.floor(Date.now() / 1000),
  toleranceSec = 300,
  replayGuard = null,
}) {
  if (!signatureHeader || !timestampHeader || !eventId) {
    return { ok: false, status: 400, reason: 'MISSING_HEADERS' };
  }

  const timestampSec = Number(timestampHeader);
  if (!Number.isInteger(timestampSec)) {
    return { ok: false, status: 400, reason: 'INVALID_TIMESTAMP' };
  }

  const ageSec = Math.abs(nowSec - timestampSec);
  if (ageSec > toleranceSec) {
    return { ok: false, status: 401, reason: 'TIMESTAMP_OUT_OF_WINDOW' };
  }

  const receivedHex = String(signatureHeader).replace(/^sha256=/i, '');
  if (!HEX_SHA256_RE.test(receivedHex)) {
    return { ok: false, status: 401, reason: 'MALFORMED_SIGNATURE' };
  }

  const expectedHeader = signWebhookPayload(secret, timestampSec, rawBody);
  const expectedHex = expectedHeader.slice('sha256='.length);

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const receivedBuf = Buffer.from(receivedHex, 'hex');

  if (
    expectedBuf.length !== receivedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, receivedBuf)
  ) {
    return { ok: false, status: 401, reason: 'INVALID_SIGNATURE' };
  }

  if (replayGuard && replayGuard.hasSeenOrRecord(eventId, nowSec)) {
    return { ok: false, status: 409, reason: 'REPLAY_DETECTED' };
  }

  return { ok: true, status: 200, reason: 'ACCEPTED', eventId };
}

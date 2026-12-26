import crypto from 'node:crypto';

export const STATES = Object.freeze({
  COLLECTING: 'COLLECTING',
  BUILDING: 'BUILDING',
  AWAITING_APPROVAL: 'AWAITING_APPROVAL',
  REVISING: 'REVISING',
  PUBLISHED: 'PUBLISHED',
  DISCARDED: 'DISCARDED',
});

export class HitlJobController {
  constructor({ bridgeUrl, bearerToken }) {
    this.bridgeUrl = bridgeUrl.replace(/\/$/, '');
    this.bearerToken = bearerToken;
    this.jobs = new Map();
  }

  getOrCreateJob(chatId) {
    const key = String(chatId);
    if (!this.jobs.has(key)) {
      this.jobs.set(key, {
        jobId: `job_${crypto.randomBytes(4).toString('hex')}`,
        chatId: key,
        state: STATES.COLLECTING,
        inbox: [],
        conversationId: null,
        staged: null,
        publishedRecord: null,
        history: [],
      });
    }
    return this.jobs.get(key);
  }

  collectMessage(chatId, { text, mediaRef = null }) {
    const job = this.getOrCreateJob(chatId);
    if (job.state !== STATES.COLLECTING) {
      throw new Error(`Cannot collect message in state ${job.state}`);
    }
    job.inbox.push({ text, mediaRef, at: new Date().toISOString() });
    return job;
  }

  async triggerBuild(chatId, { modelPreset = 'balanced', effort = 'medium' } = {}) {
    const job = this.getOrCreateJob(chatId);
    if (job.state !== STATES.COLLECTING || job.inbox.length === 0) {
      throw new Error('Collect at least one note or media item before building');
    }

    job.state = STATES.BUILDING;
    const prompt = job.inbox
      .map((item, idx) => `${idx + 1}. ${item.text}${item.mediaRef ? ` [media:${item.mediaRef}]` : ''}`)
      .join(' | ');

    const payload = await this.#callBridge({ prompt, modelPreset, effort });
    job.conversationId = payload.conversationId;
    job.staged = { ...payload, approvedSha256: payload.sha256 };
    job.state = STATES.AWAITING_APPROVAL;
    job.history.push({ state: STATES.AWAITING_APPROVAL, revision: payload.revision, sha256: payload.sha256 });
    return {
      job,
      inlineKeyboard: [[
        { text: 'Post', callback_data: `post:${job.jobId}` },
        { text: 'Edit', callback_data: `edit:${job.jobId}` },
        { text: 'Discard', callback_data: `discard:${job.jobId}` },
      ]],
    };
  }

  async requestRevision(chatId, editInstruction, { modelPreset = 'balanced', effort = 'high' } = {}) {
    const job = this.getOrCreateJob(chatId);
    if (job.state !== STATES.AWAITING_APPROVAL || !job.conversationId) {
      throw new Error('Revision requires an active AWAITING_APPROVAL job with a conversationId');
    }

    job.state = STATES.REVISING;
    const payload = await this.#callBridge({
      prompt: editInstruction,
      modelPreset,
      effort,
      resumeConversationId: job.conversationId,
    });

    if (payload.conversationId !== job.conversationId) {
      throw new Error('Bridge broke session continuity: mismatched conversationId');
    }

    job.staged = { ...payload, approvedSha256: payload.sha256 };
    job.state = STATES.AWAITING_APPROVAL;
    job.history.push({ state: STATES.REVISING, revision: payload.revision, sha256: payload.sha256 });
    return job;
  }

  approveAndPublish(chatId, expectedSha256) {
    const job = this.getOrCreateJob(chatId);
    if (job.state !== STATES.AWAITING_APPROVAL || !job.staged) {
      throw new Error('Cannot publish unless job is in AWAITING_APPROVAL');
    }
    if (expectedSha256 !== job.staged.sha256) {
      throw new Error('WYSIWYG integrity lock: staged artifact checksum changed before publish');
    }

    job.state = STATES.PUBLISHED;
    job.publishedRecord = {
      jobId: job.jobId,
      conversationId: job.conversationId,
      artifactPath: job.staged.artifactPath,
      sha256: job.staged.sha256,
      revision: job.staged.revision,
      publishedAt: new Date().toISOString(),
    };
    return job.publishedRecord;
  }

  discard(chatId) {
    const job = this.getOrCreateJob(chatId);
    job.state = STATES.DISCARDED;
    job.staged = null;
    return job;
  }

  async #callBridge(body) {
    const res = await fetch(`${this.bridgeUrl}/run`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.bearerToken}`,
      },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      throw new Error(json.error || `Bridge returned HTTP ${res.status}`);
    }
    return json.data;
  }
}

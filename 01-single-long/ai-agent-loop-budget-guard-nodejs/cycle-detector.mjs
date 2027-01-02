import { createHash } from 'node:crypto';

function canonicalize(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalize).join(',')}]`;
  }
  const keys = Object.keys(value).sort();
  const pairs = keys.map((k) => `${JSON.stringify(k)}:${canonicalize(value[k])}`);
  return `{${pairs.join(',')}}`;
}

export function fingerprintToolCall(name, args) {
  const payload = `${name}:${canonicalize(args ?? {})}`;
  return createHash('sha256').update(payload).digest('hex').slice(0, 16);
}

export class ToolCycleDetector {
  constructor({ maxIdenticalCalls = 2, maxPingPongCycles = 2 } = {}) {
    this.maxIdenticalCalls = maxIdenticalCalls;
    this.maxPingPongCycles = maxPingPongCycles;
    this.history = [];
    this.counts = new Map();
  }

  checkAndRecord(name, args) {
    const hash = fingerprintToolCall(name, args);
    const seen = (this.counts.get(hash) || 0) + 1;
    this.counts.set(hash, seen);
    this.history.push(hash);

    if (seen > this.maxIdenticalCalls) {
      return { tripped: true, reason: 'CYCLE_EXACT_REPEAT', hash, seen };
    }

    const len = this.history.length;
    const minWindow = this.maxPingPongCycles * 2;
    if (len >= minWindow) {
      const a = this.history[len - 4];
      const b = this.history[len - 3];
      const c = this.history[len - 2];
      const d = this.history[len - 1];
      if (a !== b && a === c && b === d) {
        return { tripped: true, reason: 'CYCLE_PING_PONG', hash, seen };
      }
    }

    return { tripped: false, reason: null, hash, seen };
  }
}

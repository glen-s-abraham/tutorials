import test from 'node:test';
import assert from 'node:assert/strict';
import { fingerprintToolCall, ToolCycleDetector } from './cycle-detector.mjs';
import { runGuardedAgent } from './agent-budget-guard.mjs';

test('canonical fingerprint ignores JSON key order', () => {
  const h1 = fingerprintToolCall('lookupInvoice', { invoiceId: 'INV-1', retry: true });
  const h2 = fingerprintToolCall('lookupInvoice', { retry: true, invoiceId: 'INV-1' });
  assert.equal(h1, h2);
});

test('ToolCycleDetector halts exact repeat on third identical call', () => {
  const detector = new ToolCycleDetector({ maxIdenticalCalls: 2 });
  assert.equal(detector.checkAndRecord('lookupInvoice', { id: 1 }).tripped, false);
  assert.equal(detector.checkAndRecord('lookupInvoice', { id: 1 }).tripped, false);
  const third = detector.checkAndRecord('lookupInvoice', { id: 1 });
  assert.equal(third.tripped, true);
  assert.equal(third.reason, 'CYCLE_EXACT_REPEAT');
});

test('ToolCycleDetector halts A-B-A-B ping-pong oscillation', () => {
  const detector = new ToolCycleDetector({ maxIdenticalCalls: 2 });
  assert.equal(detector.checkAndRecord('lookupInvoice', { id: 1 }).tripped, false);
  assert.equal(detector.checkAndRecord('searchDocs', { q: 'sla' }).tripped, false);
  assert.equal(detector.checkAndRecord('lookupInvoice', { id: 1 }).tripped, false);
  const fourth = detector.checkAndRecord('searchDocs', { q: 'sla' });
  assert.equal(fourth.tripped, true);
  assert.equal(fourth.reason, 'CYCLE_PING_PONG');
});

test('runGuardedAgent enforces USD cost budget before next LLM call', async () => {
  let calls = 0;
  const result = await runGuardedAgent({
    prompt: 'Summarize logs',
    model: {
      async complete() {
        calls += 1;
        return {
          usage: { inputTokens: 10_000, outputTokens: 2_000 },
          toolCall: { name: 'noop', args: { step: calls } },
        };
      },
    },
    tools: { noop: async () => ({ ok: true }) },
    limits: { maxSteps: 10, maxTotalTokens: 100_000, maxCostUsd: 0.05 },
  });
  assert.equal(result.status, 'HALTED');
  assert.equal(result.reason, 'COST_BUDGET_EXCEEDED');
  assert.equal(result.steps, 1);
});

test('runGuardedAgent aborts stalled tool calls with AbortSignal.timeout', async () => {
  const result = await runGuardedAgent({
    prompt: 'Slow downstream call',
    model: {
      async complete(_messages, { signal }) {
        return new Promise((resolve, reject) => {
          const timer = setTimeout(() => resolve({ usage: {}, text: 'too late' }), 5_000);
          signal.addEventListener(
            'abort',
            () => {
              clearTimeout(timer);
              reject(signal.reason);
            },
            { once: true }
          );
        });
      },
    },
    tools: {},
    limits: { timeoutMs: 60 },
  });
  assert.equal(result.status, 'HALTED');
  assert.equal(result.reason, 'TIMEOUT_EXCEEDED');
});

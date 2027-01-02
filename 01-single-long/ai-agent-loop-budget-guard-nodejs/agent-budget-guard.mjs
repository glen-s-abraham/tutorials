import { ToolCycleDetector } from './cycle-detector.mjs';

export class AgentBudgetGuard {
  constructor({
    maxSteps = 8,
    maxTotalTokens = 12_000,
    maxCostUsd = 0.05,
    timeoutMs = 5_000,
    inputCostPer1M = 3.0,
    outputCostPer1M = 15.0,
    maxIdenticalCalls = 2,
  } = {}) {
    this.maxSteps = maxSteps;
    this.maxTotalTokens = maxTotalTokens;
    this.maxCostUsd = maxCostUsd;
    this.timeoutMs = timeoutMs;
    this.inputCostPer1M = inputCostPer1M;
    this.outputCostPer1M = outputCostPer1M;
    this.cycles = new ToolCycleDetector({ maxIdenticalCalls });
    this.steps = 0;
    this.inputTokens = 0;
    this.outputTokens = 0;
    this.costUsd = 0;
  }

  recordUsage({ inputTokens = 0, outputTokens = 0 } = {}) {
    this.inputTokens += inputTokens;
    this.outputTokens += outputTokens;
    const stepCost =
      (inputTokens / 1_000_000) * this.inputCostPer1M +
      (outputTokens / 1_000_000) * this.outputCostPer1M;
    this.costUsd = Number((this.costUsd + stepCost).toFixed(6));
  }

  get totalTokens() {
    return this.inputTokens + this.outputTokens;
  }

  checkBeforeStep(signal) {
    if (signal?.aborted) {
      return { ok: false, reason: 'TIMEOUT_EXCEEDED' };
    }
    if (this.steps >= this.maxSteps) {
      return { ok: false, reason: 'MAX_STEPS_EXCEEDED' };
    }
    if (this.totalTokens >= this.maxTotalTokens) {
      return { ok: false, reason: 'TOKEN_BUDGET_EXCEEDED' };
    }
    if (this.costUsd >= this.maxCostUsd) {
      return { ok: false, reason: 'COST_BUDGET_EXCEEDED' };
    }
    return { ok: true, reason: null };
  }

  snapshot(status, reason = null, answer = null) {
    return {
      status,
      reason,
      steps: this.steps,
      totalTokens: this.totalTokens,
      costUsd: this.costUsd,
      answer,
    };
  }
}

export async function runGuardedAgent({ prompt, model, tools, limits }) {
  const guard = new AgentBudgetGuard(limits);
  const signal = AbortSignal.timeout(guard.timeoutMs);
  const messages = [{ role: 'user', content: prompt }];

  try {
    while (true) {
      const pre = guard.checkBeforeStep(signal);
      if (!pre.ok) return guard.snapshot('HALTED', pre.reason);

      guard.steps += 1;
      const reply = await model.complete(messages, { signal });
      guard.recordUsage(reply.usage);

      if (!reply.toolCall) {
        return guard.snapshot('COMPLETED', null, reply.text);
      }

      const { name, args } = reply.toolCall;
      const cycle = guard.cycles.checkAndRecord(name, args);
      if (cycle.tripped) {
        return guard.snapshot('HALTED', cycle.reason);
      }

      const toolResult = await tools[name](args, { signal });
      messages.push({ role: 'assistant', toolCall: reply.toolCall });
      messages.push({ role: 'tool', name, content: JSON.stringify(toolResult) });
    }
  } catch (err) {
    if (err?.name === 'TimeoutError' || signal.aborted) {
      return guard.snapshot('HALTED', 'TIMEOUT_EXCEEDED');
    }
    throw err;
  }
}

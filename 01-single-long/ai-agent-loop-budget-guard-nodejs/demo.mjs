import { runNaiveAgent } from './naive-agent-loop.mjs';
import { runGuardedAgent } from './agent-budget-guard.mjs';

const billingTools = {
  lookupInvoice: async ({ invoiceId }) => ({
    ok: false,
    error: `HTTP 503 billing-api temporarily unavailable for ${invoiceId}`,
  }),
  searchDocs: async ({ query }) => ({
    ok: true,
    snippets: [`No exact policy match for: ${query}`],
  }),
  fetchOrder: async ({ orderId }) => ({
    ok: true,
    orderId,
    status: 'SHIPPED',
    carrier: 'BlueDart',
  }),
};

// Model 1: Keeps retrying the same failing invoice lookup forever
const retryLoopModel = {
  async complete(messages) {
    const contextTokens = 650 + messages.length * 180;
    return {
      usage: { inputTokens: contextTokens, outputTokens: 140 },
      toolCall: { name: 'lookupInvoice', args: { invoiceId: 'INV-8841', retry: true } },
    };
  },
};

// Model 2: Ping-pongs between two tools with reordered JSON keys
const pingPongModel = {
  turn: 0,
  async complete() {
    this.turn += 1;
    const isOdd = this.turn % 2 === 1;
    const toolCall = isOdd
      ? { name: 'lookupInvoice', args: { retry: true, invoiceId: 'INV-8841' } }
      : { name: 'searchDocs', args: { query: 'refund timeout policy', region: 'IN' } };
    return {
      usage: { inputTokens: 900, outputTokens: 120 },
      toolCall,
    };
  },
};

// Model 3: Distinct heavy calls that blow past the token/USD budget
const budgetBurnModel = {
  turn: 0,
  async complete() {
    this.turn += 1;
    return {
      usage: { inputTokens: 4200, outputTokens: 600 },
      toolCall: { name: 'searchDocs', args: { query: `enterprise SLA clause ${this.turn}` } },
    };
  },
};

// Model 4: Happy path — one tool call, then clean final answer
const healthyModel = {
  turn: 0,
  async complete() {
    this.turn += 1;
    if (this.turn === 1) {
      return {
        usage: { inputTokens: 520, outputTokens: 90 },
        toolCall: { name: 'fetchOrder', args: { orderId: 'ORD-4092' } },
      };
    }
    return {
      usage: { inputTokens: 780, outputTokens: 110 },
      text: 'Order ORD-4092 is SHIPPED via BlueDart.',
    };
  },
};

async function main() {
  console.log('=== 1. Naive Agent Loop (No Budget or Cycle Guard) ===');
  const naive = await runNaiveAgent({
    prompt: 'Check status of invoice INV-8841',
    model: retryLoopModel,
    tools: billingTools,
    safetyStop: 25,
  });
  console.log(JSON.stringify(naive));

  console.log('\n=== 2. Guarded Agent: Exact-Repeat Loop (A -> A -> A) ===');
  const exact = await runGuardedAgent({
    prompt: 'Check status of invoice INV-8841',
    model: retryLoopModel,
    tools: billingTools,
    limits: { maxSteps: 10, maxTotalTokens: 12000, maxCostUsd: 0.05, maxIdenticalCalls: 2 },
  });
  console.log(JSON.stringify(exact));

  console.log('\n=== 3. Guarded Agent: Ping-Pong Cycle (A -> B -> A -> B) ===');
  const pingPong = await runGuardedAgent({
    prompt: 'Resolve billing timeout for INV-8841',
    model: pingPongModel,
    tools: billingTools,
    limits: { maxSteps: 10, maxTotalTokens: 12000, maxCostUsd: 0.05, maxIdenticalCalls: 2 },
  });
  console.log(JSON.stringify(pingPong));

  console.log('\n=== 4. Guarded Agent: Hard Token Budget Cutoff ===');
  const budget = await runGuardedAgent({
    prompt: 'Audit every enterprise SLA clause',
    model: budgetBurnModel,
    tools: billingTools,
    limits: { maxSteps: 10, maxTotalTokens: 8000, maxCostUsd: 0.05, maxIdenticalCalls: 2 },
  });
  console.log(JSON.stringify(budget));

  console.log('\n=== 5. Guarded Agent: Healthy Completion ===');
  const ok = await runGuardedAgent({
    prompt: 'Where is order ORD-4092?',
    model: healthyModel,
    tools: billingTools,
    limits: { maxSteps: 6, maxTotalTokens: 8000, maxCostUsd: 0.05 },
  });
  console.log(JSON.stringify(ok));
}

main();

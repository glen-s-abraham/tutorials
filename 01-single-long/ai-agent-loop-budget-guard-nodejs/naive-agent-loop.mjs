export async function runNaiveAgent({ prompt, model, tools, safetyStop = 25 }) {
  const messages = [{ role: 'user', content: prompt }];
  let steps = 0;
  let totalTokens = 0;

  // Trap: no step cap, no token budget, no cycle check, no timeout
  while (steps < safetyStop) {
    steps += 1;
    const reply = await model.complete(messages);
    totalTokens += reply.usage.inputTokens + reply.usage.outputTokens;

    if (!reply.toolCall) {
      return { status: 'COMPLETED', steps, totalTokens, answer: reply.text };
    }

    const { name, args } = reply.toolCall;
    const toolResult = await tools[name](args);
    messages.push({ role: 'assistant', toolCall: reply.toolCall });
    messages.push({ role: 'tool', name, content: JSON.stringify(toolResult) });
  }

  return {
    status: 'RUNAWAY_EMERGENCY_KILL',
    steps,
    totalTokens,
    answer: null,
  };
}

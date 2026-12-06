const HOST = process.env.OLLAMA_HOST || 'http://localhost:11434';
const prompt = 'Explain SQL injection in one crisp sentence.';

// 1. OpenAI-compatible endpoint (base_url = http://localhost:11434/v1)
const oai = await fetch(`${HOST}/v1/chat/completions`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ollama' },
  body: JSON.stringify({ model: 'qwen3:8b', messages: [{ role: 'user', content: prompt }] }),
}).then((r) => r.json());
console.log('OpenAI /v1:', oai.choices[0].message.content);

// 2. Anthropic-compatible base URL (client appends /v1/messages)
const ant = await fetch(`${HOST}/v1/messages`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-api-key': 'ollama', 'anthropic-version': '2023-06-01' },
  body: JSON.stringify({ model: 'qwen3:8b', max_tokens: 128, messages: [{ role: 'user', content: prompt }] }),
}).then((r) => r.json());
console.log('Anthropic /v1/messages:', ant.content[0].text);

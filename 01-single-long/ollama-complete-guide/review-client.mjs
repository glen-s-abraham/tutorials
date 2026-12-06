const HOST = process.env.OLLAMA_HOST || 'http://localhost:11434';
const schema = {
  type: 'object',
  properties: {
    severity: { type: 'string', enum: ['low', 'medium', 'high'] },
    issue: { type: 'string' },
    fix: { type: 'string' },
  },
  required: ['severity', 'issue', 'fix'],
};
const res = await fetch(`${HOST}/api/chat`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    model: 'code-reviewer', stream: false, format: schema,
    messages: [{ role: 'user', content: 'db.query("SELECT * FROM users WHERE id=" + id)' }],
  }),
});
console.log(JSON.parse((await res.json()).message.content));

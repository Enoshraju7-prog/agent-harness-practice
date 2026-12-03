server.mjs:39-56
function providerConfig() {
  if (process.env.MOCK_MODEL_URL) { // test-only: a local fake chat-completions server
    return { provider: { name: 'Mock', api: 'chat-completions', baseUrl: process.env.MOCK_MODEL_URL,
      credentials: { apiKey: 'sk-mock-0123456789abcdef0123', storage: 'memory' }, streamUsage: false }, model: 'mock-organizer' };
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return { provider: { name: 'Anthropic', api: 'anthropic', thinking: { type: 'adaptive' },
      credentials: { apiKeyEnv: 'ANTHROPIC_API_KEY', storage: 'memory' } },
    model: process.env.MODEL_ID || 'claude-opus-5-5' };
  }
  if (process.env.OPENAI_API_KEY) {
    if (!process.env.MODEL_ID) throw Error('Set MODEL_ID in .env to an OpenAI model your account can use');
    return { provider: { name: 'OpenAI', api: 'responses', baseUrl: 'https://api.openai.com/v1',
      credentials: { apiKeyEnv: 'OPENAI_API_KEY', storage: 'memory' } },
    model: process.env.MODEL_ID };
  }
  throw Error('No API key found. Copy .env.example to .env, add ANTHROPIC_API_KEY or OPENAI_API_KEY, then restart.');
}

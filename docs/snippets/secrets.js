lib/secrets.mjs:7-21
export const API_KEY_PATTERNS = [
  { name: 'sk-style-key', pattern: 'sk-[A-Za-z0-9_-]{16,}' },                       // OpenAI, Anthropic and many others
  { name: 'api-key-assignment', pattern: '[A-Z0-9_]*API_KEY\\s*[=:]\\s*["\']?[A-Za-z0-9_./+-]{8,}' },
  { name: 'aws-access-key', pattern: 'AKIA[0-9A-Z]{16}' },
  { name: 'github-token', pattern: 'gh[pousr]_[A-Za-z0-9]{30,}' },
  { name: 'private-key-block', pattern: '-----BEGIN [A-Z ]*PRIVATE KEY-----[\\s\\S]*?-----END [A-Z ]*PRIVATE KEY-----' },
];

const compiled = API_KEY_PATTERNS.map(p => new RegExp(p.pattern, 'g'));

// Guardrail 1: file names whose contents must never be read.
export function isSecretFileName(path) {
  const name = basename(String(path ?? ''));
  return name === '.env' || name.startsWith('.env.') || name.endsWith('.key');
}

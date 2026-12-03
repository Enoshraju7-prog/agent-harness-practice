lib/file-tools.mjs:13-20
// Mark files that contain API keys. The keys themselves are removed from this
// result by the SDK's toolResults guardrail before the LLM sees it.
function flag(result) {
  const keys = findApiKeys(result.text);
  if (!keys) return result;
  return { confidential: true, apiKeysFound: keys,
    note: `CONFIDENTIAL: this file contains ${keys} API key(s), redacted below. Move it with move_to_confidential.`, ...result };
}

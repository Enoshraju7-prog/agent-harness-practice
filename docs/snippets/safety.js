server.mjs:110-133
const blockedListeners = new Map(); // sessionId -> (ctx, path) => void
const SAFETY = {
    hooks: [
      // Shield 1 (on the tool call): never read .env or *.key files.
      hook.beforeTool({
        name: 'block-secret-files', tools: ['files.read_file'],
        run: ctx => {
          const path = ctx.arguments?.path;
          if (!isSecretFileName(path)) return { action: 'allow' };
          blockedListeners.get(ctx.sessionId)?.(ctx, path);
          return { action: 'block', code: 'secret_file',
            feedbackToModel: `Reading "${path}" is blocked by a guardrail: files named .env or ending in .key may hold secrets. Treat it as confidential and move it with move_to_confidential.` };
        },
      }),
    ],
    guardrails: {
      // Shield 2 (on the tool response): redact API keys before the LLM sees file text.
      toolResults: [{
        tools: ['files.read_file'],
        rules: API_KEY_PATTERNS.map(p => guard.regex({ name: `redact-${p.name}`, pattern: p.pattern,
          action: 'redact', replacement: '[REDACTED API KEY]' })),
      }],
    },
};

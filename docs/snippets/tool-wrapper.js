lib/file-tools.mjs:63-86
export function fileTools({ getRoot, onActivity = () => {} }) {
  const schema = properties => ({ type: 'object', properties,
    required: Object.keys(properties), additionalProperties: false });
  const string = description => ({ type: 'string', description });

  const tool = (name, description, inputSchema, run) => ({ description, inputSchema,
    async execute(args, context) {
      context.signal.throwIfAborted();
      const root = getRoot();
      if (!root) throw Error('No organize run is active');
      if (await realpath(context.workspace) !== root) throw Error('Wrong workspace');
      const ids = { sessionId: context.sessionId, turnId: context.turnId, callId: context.callId };
      const started = Date.now();
      onActivity({ ...ids, phase: 'start', name, args });
      try {
        const result = await run(root, args);
        onActivity({ ...ids, phase: 'ok', name, args, result, ms: Date.now() - started });
        return result;
      } catch (error) {
        onActivity({ ...ids, phase: 'error', name, args, error: error.message, ms: Date.now() - started });
        throw error;
      }
    },
  });

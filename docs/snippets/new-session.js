server.mjs:148-159
  emit({ type: 'phase', phase: 'agent' });
  const session = await agent.newSession({ workspace: root, scratch: false, ...SAFETY });
  blockedListeners.set(session.id, (ctx, path) =>
    emit({ type: 'tool', callId: ctx.callId, name: 'read_file', args: { path }, status: 'blocked',
      error: 'Guardrail: .env and *.key files are never read' }));
  activeRun = { session };
  const onActivity = record => {
    if (record.sessionId !== session.id) return;
    emit({ type: 'tool', callId: record.callId, name: record.name, args: record.args, status: record.phase,
      result: record.result, error: record.error, ms: record.ms });
  };
  listeners.add(onActivity);

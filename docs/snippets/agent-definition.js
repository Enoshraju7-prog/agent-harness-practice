server.mjs:78-94
  agent = harness.createAgent({
    name: `${AGENT_VERSION}-${provider.name}-${model}`.toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
    instructions: INSTRUCTIONS,
    defaultModel: { provider: provider.name, name: model },
    tools: ['files.list_directory', 'files.read_file', 'files.create_directory',
      'files.remove_empty_directory', 'files.move_file', 'files.move_to_confidential'],
    planning: false, scheduling: false,
    // Built-in memory: the harness gives the agent memory_search/remember/read/update/forget,
    // stored durably in .openworker-state under this scope (shared by every folder you organize).
    memory: true, memoryScope: 'file-organizer:local-user',
    // Built-in ask_user: the run pauses with a "question" until the page sends an answer.
    builtinTools: { askUser: true, readHistory: false },
    // Only moves into Confidential/ wait for the user; every other tool runs automatically.
    approvals: { mode: 'only', tools: ['files.move_to_confidential'] },
    limits: { maxModelCalls: 80, maxOutputTokens: 64000, maxOutputTokensPerCall: 8192, summaryTokens: 1024 },
  });
  await agent.ready();

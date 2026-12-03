server.mjs:69-74
async function startHarness() {
  const { provider, model } = providerConfig();
  modelLabel = `${provider.name} · ${model}`;
  harness = await Harness.start({ stateDir: process.env.STATE_DIR ?? join(PROJECT_ROOT, '.openworker-state'), sandbox: 'off' });
  await harness.setModelProvider(provider);
  await harness.registerTools(fileTools({

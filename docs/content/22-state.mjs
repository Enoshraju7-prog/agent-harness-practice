export default {
  slug: 'state', order: 22, section: 'Walkthrough', nav: '.openworker-state', icon: 'database',
  title: 'Where state lives: .openworker-state',
  description: 'Harness.start() creates one folder that holds agent definitions, sessions, history and memories. It survives restarts and reset.sh, and stays out of git.',
  body: async h => `
${await h.code('ex-state-tree.txt', { lang: 'text' })}

<h2>Agent versions</h2>
<p>An agent definition (instructions, tools, approvals, memory settings) is <strong>immutable</strong> once stored. Changing any of it under the same name would conflict with sessions that already used it. So each change got a new name, and all three versions sit side by side:</p>
<div class="table-wrap"><table>
<tr><th>Name</th><th>Added</th></tr>
<tr><td><code>file-organizer-v1-openai-gpt-6-luna</code></td><td><span class="tag v1">v1</span> five tools, streaming UI</td></tr>
<tr><td><code>file-organizer-v2-openai-gpt-6-luna</code></td><td><span class="tag v2">v2</span> <code>move_to_confidential</code> + approvals (hooks and guardrails are session options)</td></tr>
<tr><td><code>file-organizer-v3-openai-gpt-6-luna</code></td><td><span class="tag v3">v3</span> <code>memory</code>, <code>memoryScope</code>, <code>askUser</code></td></tr>
</table></div>
<p>The model is part of the name too, so switching <code>MODEL_ID</code> in <code>.env</code> registers a fresh agent instead of clashing with the old one.</p>

<h2>Memories</h2>
<p>Memories are rows in the <code>assistant_memories</code> table. The scope you choose (<code>file-organizer:local-user</code>) is stored as a hashed id. Each row's <code>data</code> column holds a JSON object of entries with id, revision, summary and content.</p>
${await h.code('ex-sqlite.sh')}

<h2>What resets what</h2>
<div class="table-wrap"><table>
<tr><th>Action</th><th>Test folders</th><th>Memories &amp; history</th></tr>
<tr><td><code>./reset.sh</code></td><td>Restored from backups</td><td>Kept</td></tr>
<tr><td>Restart <code>npm start</code></td><td>Unchanged</td><td>Kept</td></tr>
<tr><td><code>rm -rf .openworker-state</code></td><td>Unchanged</td><td>Gone: agents are re-registered on next start</td></tr>
<tr><td><code>STATE_DIR=/tmp/x npm start</code></td><td>Unchanged</td><td>Uses a separate, empty state (handy for demos and tests)</td></tr>
</table></div>
${h.callout('warn', 'Never commit it', '<p><code>.openworker-state/</code> is in <code>.gitignore</code>, together with <code>.env</code> and <code>node_modules/</code>. It holds your run history and memories. API keys are passed with <code>storage: \'memory\'</code>, so they are not written there.</p>')}
`,
};

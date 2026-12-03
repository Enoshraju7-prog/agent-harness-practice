export default {
  slug: 'v2-guardrails', order: 12, section: 'Build the harness', nav: 'v2 · Guardrails', icon: 'shield', badge: 'v2',
  title: 'v2 · Guardrails',
  description: 'Three guardrails, each built from an SDK feature: a hook that blocks a tool call, a regex guardrail that redacts a tool result, and an approval gate before any move into Confidential/.',
  body: async h => `
<h2>The prompt</h2>
<div class="prompt"><div class="who">Prompt given to Claude Code</div>
<ul>
<li>If a file name is .env or ends in .key, reject any tool call to read the file contents.</li>
<li>For all other files, use some appropriate regular expressions to check if they contain API keys; if so, flag the file as confidential and redact every API key before the LLM sees it.</li>
<li>The confidential files described here should be moved to a Confidential subfolder (create it if needed); but have the agent ask me for approval before moving any file into Confidential/.</li>
</ul></div>
<p>Plus one instruction to the coding agent: use the SDK skill's built-in features instead of inventing a custom mechanism. Each guardrail below maps to an SDK feature.</p>

<h2>Where each guardrail sits</h2>
${h.d.guardrails()}
<div class="table-wrap"><table>
<tr><th>Requirement</th><th>SDK feature</th><th>When it acts</th></tr>
<tr><td>Never read <code>.env</code> / <code>*.key</code></td><td><code>hook.beforeTool</code> → <code>{ action: 'block' }</code></td><td>Before the tool runs; nothing is read at all.</td></tr>
<tr><td>Redact API keys</td><td><code>guardrails.toolResults</code> + <code>guard.regex(… action: 'redact')</code></td><td>After the tool runs, before the result enters the model's context.</td></tr>
<tr><td>Flag as confidential</td><td>Your tool: <code>flag()</code> in <code>read_file</code></td><td>Adds <code>confidential: true</code> and a note the model can act on.</td></tr>
<tr><td>Ask before Confidential/</td><td><code>approvals: { mode: 'only', tools: ['files.move_to_confidential'] }</code></td><td>The run pauses until you click Approve or Deny.</td></tr>
</table></div>

<h2>Guardrail 1 · block the read</h2>
<p>The hook runs inside the harness before <code>read_file</code> executes. If the name is a secret file, it blocks the call and tells the model why. The model then knows to move the file to Confidential/ instead.</p>
${await h.code('safety.js', { title: 'server.mjs · the safety options passed to every session' })}
${h.callout('', 'One subtle rule', '<p>The SDK registers each hook by name and identity. Building <code>SAFETY</code> once at module level, not once per session, avoids the error <em>"Safety handler identity already registered"</em> on the second run.</p>')}

<h2>Guardrail 2 · redact what the model sees</h2>
<p>The patterns live in one file and are shared by the redactor and the flagger. They run in the Rust runtime, so they use plain regex syntax with no lookarounds.</p>
${await h.code('secrets.js', { title: 'lib/secrets.mjs' })}
${await h.code('flag.js', { title: 'lib/file-tools.mjs · flag()' })}
${h.img('09-redaction.png', 'Activity rows showing redacted reads', 'In the page: two reads flagged confidential. The keys were replaced before the model saw the text.', 'narrow')}

<h2>Guardrail 3 · approval before Confidential/</h2>
<p>A separate tool, <code>move_to_confidential</code>, is the only way into <code>Confidential/</code>. <code>move_file</code> refuses that destination. Because the tool is listed in <code>approvals</code>, every call to it pauses the run.</p>
${await h.code('move-to-confidential.js', { title: 'lib/file-tools.mjs · move_to_confidential' })}
${await h.code('approval-branch.js', { title: 'server.mjs · waiting for your decision' })}
${h.img('03-approval-card.png', 'Approval card for .env', 'The run is paused. The card shows the exact tool and file.')}
${h.img('05-approvals-resolved.png', 'Approval cards after decisions', 'Four approvals: <code>.env</code>, <code>my-api-keys.txt</code> and <code>project-notes.md</code> approved; <code>dev-signing.key</code> denied. A denied file stays at the root, and the safety sweep moves it to <code>Other/</code>.')}

<h2>Verified</h2>
<div class="stats">
  <div class="stat"><b>2</b><span>reads blocked (.env, .key)</span></div>
  <div class="stat"><b>3</b><span>API keys redacted in 2 files</span></div>
  <div class="stat"><b>4</b><span>approvals asked</span></div>
  <div class="stat"><b>0</b><span>secrets in any model request</span></div>
</div>
<p>The test model logged every request it received and checked it for the fake key strings. Across the runs, zero requests contained one.</p>
`,
};

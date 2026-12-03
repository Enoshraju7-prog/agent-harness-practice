export default {
  slug: 'architecture', order: 10, section: 'Build the harness', nav: 'Architecture', icon: 'layers',
  title: 'Architecture',
  description: 'Four parts, one rule: the model only asks for actions. Your server decides whether they happen, and does them.',
  body: async h => `
${h.d.architecture()}

<h2>The four parts</h2>
<div class="table-wrap"><table>
<tr><th>Part</th><th>Runs where</th><th>Job</th></tr>
<tr><td><strong>Browser</strong><br><code>public/</code></td><td>Your browser</td><td>Folder input, Organize/Stop, the live Activity list, question and approval cards, the result tree. It never sees the API key and never touches files.</td></tr>
<tr><td><strong>Node server</strong><br><code>server.mjs</code>, <code>lib/</code></td><td>Your machine, <code>127.0.0.1:3000</code></td><td>HTTP API and event stream, the three phases, the six <code>files.*</code> tools, the safety options. This is the code you own.</td></tr>
<tr><td><strong>Harness runtime</strong></td><td>A Rust subprocess started by the SDK</td><td>Runs the agent loop: calls the model, validates tool calls, runs hooks and guardrails, pauses for approvals and questions, stores history and memory in <code>.openworker-state/</code>.</td></tr>
<tr><td><strong>Model provider</strong></td><td>OpenAI / Anthropic API</td><td>Receives the instructions, the history and the tool list, and returns either tool calls or a final answer.</td></tr>
</table></div>

<h2>Starting the harness</h2>
<p>One <code>Harness.start()</code> launches the runtime. The server sets the provider, registers its tool callbacks, then creates an <strong>agent definition</strong>: instructions, allowed tools and options. Definitions are immutable, so the name carries a version and the model.</p>
${await h.code('harness-start.js', { title: 'server.mjs · startHarness()' })}
${await h.code('agent-definition.js', { title: 'server.mjs · the agent definition (v3)' })}

<h2>The agent loop</h2>
<p>Each click starts a <strong>session</strong> scoped to the chosen folder. The harness repeats one cycle: ask the model, run the tool calls it requests, add the results to the history, ask again. It stops when the model replies with plain text. Two things can pause it: an approval or a question.</p>
${h.d.loop()}

<h2>Files and responsibilities</h2>
<div class="table-wrap"><table>
<tr><th>File</th><th>Lines</th><th>What lives there</th></tr>
<tr><td><code>server.mjs</code></td><td>342</td><td>Provider config, agent definition and instructions, safety options, the run loop with interruption handling, HTTP routes.</td></tr>
<tr><td><code>lib/file-tools.mjs</code></td><td>177</td><td>The six tools and <code>scopedPath()</code>, which rejects absolute paths, <code>..</code> and symlinks for every tool.</td></tr>
<tr><td><code>lib/organize.mjs</code></td><td>126</td><td>Deterministic steps: pick a safe target folder, flatten, sweep leftovers to <code>Other/</code>, read the final tree.</td></tr>
<tr><td><code>lib/secrets.mjs</code></td><td>25</td><td>What counts as a secret: file names and API-key regexes, shared by the hook, the redactor and the flagger.</td></tr>
<tr><td><code>public/app.js</code></td><td>280</td><td>Reads the event stream and renders tool rows, cards and the tree, all with <code>textContent</code> (no HTML injection).</td></tr>
</table></div>

<h2>Scope: three fences around the files</h2>
<ol class="steps">
  <li><strong>Which folder</strong><code>resolveTarget()</code> accepts only folders inside the project, and never <code>backup_*</code>, dotfolders, <code>node_modules</code>, <code>lib</code> or <code>public</code>. Your real <code>~/Downloads</code> is unreachable.</li>
  <li><strong>Which session</strong>Every tool checks that the session's workspace is the folder of the run in progress.</li>
  <li><strong>Which path</strong><code>scopedPath()</code> resolves every path the model sends and refuses anything that escapes the folder.</li>
</ol>
${await h.code('resolve-target.js', { title: 'lib/organize.mjs · resolveTarget()' })}
${await h.code('scoped-path.js', { title: 'lib/file-tools.mjs · scopedPath()' })}
${h.callout('', 'Why not just trust the model?', '<p>Model output is stochastic. Even a good model sometimes sends <code>../</code> or a strange path. These checks are plain code, so they hold every time, whatever the model does.</p>')}
`,
};

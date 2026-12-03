export default {
  slug: 'setup', order: 1, section: 'Getting started', nav: 'Set up and run', icon: 'terminal',
  title: 'Set up and run',
  description: 'From an empty folder to a running agent in a few commands. The SDK skill writes the harness and you supply one API key.',
  body: async h => `
<h2>Prerequisites</h2>
<ul>
  <li><strong>Node.js</strong>: the app uses modern Node (built-in <code>--env-file</code>, <code>fetch</code>, streams). This project ran on Node 26.</li>
  <li><strong>Claude Code</strong> (or another coding agent) to apply the prompts.</li>
  <li><strong>One model API key</strong>: OpenAI or Anthropic. It goes in <code>.env</code>, which is never committed and never printed.</li>
</ul>

<h2>1 · Install the harness skill</h2>
<p>The SDK ships a <em>skill</em>: reference docs the coding agent reads before writing code. That way it uses the SDK's real features (tools, approvals, hooks, memory) instead of inventing its own. <code>--project .</code> installs it in this folder only.</p>
${await h.code('ex-install.sh')}

<h2>2 · Make the practice folders</h2>
<p>Before any agent, the first prompt created a fake messy Downloads folder, an untouched backup, and a reset script. Some files are nested so there is something to flatten. Four hold <strong>fake</strong> secrets so the guardrails have something to catch.</p>
<div class="table-wrap"><table>
<tr><th>Folder</th><th>Contents</th></tr>
<tr><td><code>test_downloads/</code></td><td>27 files: pdf, docx, md, txt, py, csv, json, images, zip. Some sit in <code>old_stuff/misc/</code> and <code>New Folder/</code>. Includes the fake <code>.env</code>, <code>dev-signing.key</code> and <code>my-api-keys.txt</code>, plus ambiguous files like <code>family_trip_goa_kids.md</code>.</td></tr>
<tr><td><code>test_temp1/</code></td><td>A second messy folder with 7 files: kids' camp, client visit, dentist, a recipe. Used to show that memory carries over to another folder.</td></tr>
<tr><td><code>backup_*</code></td><td>Untouched copies. The app refuses to organize these.</td></tr>
</table></div>
${await h.code('reset.sh', { title: 'reset.sh' })}

<h2>3 · Add your key and start</h2>
${await h.code('ex-env.txt')}
${await h.code('ex-run.sh')}
<p>Open <a href="http://localhost:3000">http://localhost:3000</a>. The pill at the top right shows which provider and model the agent uses.</p>
${h.img('01-app-start.png', 'The app before a run', 'Before a run: folder input, the three phases, and empty Activity, Agent and Result panels.')}

${h.callout('warn', 'The app is local on purpose', '<p>The server listens on <code>127.0.0.1</code> only. Its tools act on real files on your disk, and the harness runtime is a native subprocess. That is why the organizer runs on your machine and this documentation site is what is deployed. See <a href="/deploy">Ship it</a>.</p>')}

<h2>Choosing the model</h2>
<p><code>providerConfig()</code> picks the provider from whichever key is in <code>.env</code>. A third, test-only branch points at a local fake model, which is how the screenshots here were made without spending tokens.</p>
${await h.code('provider.js', { title: 'server.mjs · providerConfig()' })}
`,
};

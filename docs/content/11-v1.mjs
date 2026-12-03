export default {
  slug: 'v1-harness', order: 11, section: 'Build the harness', nav: 'v1 · The agent loop', icon: 'loop', badge: 'v1',
  title: 'v1 · The agent loop',
  description: 'Five tools, one instruction block and a streaming loop. That is enough for a model to sort a folder, and for you to watch it happen.',
  body: async h => `
<h2>The prompt</h2>
<div class="prompt"><div class="who">Prompt given to Claude Code</div>
<p>Use the openworker-harness-builder skill to build a small local file-organizing agent using the OpenWorker Harness SDK. This should be a web app that allows the user to input a directory name (defaulting to test_downloads/). When the user hits an "Organize" button, first flatten the files in that folder and its subdirectories by moving every file to the root of that directory; after that, delete all of the (now empty) subdirectories. Then examine the files and create appropriate subfolders to move the files into; during this step, have the UI show the user what the agent is doing by listing each tool call. Make sure every file is moved into some subdirectory automatically. Create and give the agent harness tools to list a directory, read a file, create a subdirectory, remove an empty subdirectory, and move a file.</p></div>
<p>The one edit from the course version: the default folder is <code>test_downloads/</code>, not <code>Downloads/</code>. That single change keeps the real Downloads folder safe.</p>

<h2>The tools</h2>
<p>A tool is a name, a description, a JSON Schema for its input, and an <code>execute</code> function in your process. The model only sees the first three.</p>
<div class="table-wrap"><table>
<tr><th>Tool</th><th>Input</th><th>Does</th></tr>
<tr><td><code>files.list_directory</code></td><td><code>{ path }</code></td><td>Names and types (file/directory), hides <code>.DS_Store</code>.</td></tr>
<tr><td><code>files.read_file</code></td><td><code>{ path }</code></td><td>Up to 64 KiB of UTF-8 text. Binary or empty files return a note instead.</td></tr>
<tr><td><code>files.create_directory</code></td><td><code>{ path }</code></td><td>One new subfolder.</td></tr>
<tr><td><code>files.remove_empty_directory</code></td><td><code>{ path }</code></td><td><code>rmdir</code>, which refuses non-empty folders.</td></tr>
<tr><td><code>files.move_file</code></td><td><code>{ from, to }</code></td><td><code>link</code> then <code>unlink</code>, so an existing file is never overwritten.</td></tr>
</table></div>
<p>Every tool goes through one wrapper. It checks the workspace and reports <em>start</em> and <em>ok/error</em> to the page, which is how each call shows up live.</p>
${await h.code('tool-wrapper.js', { title: 'lib/file-tools.mjs · the tool wrapper' })}

<h2>Deterministic steps around the agent</h2>
<p>"Flatten first" and "every file ends up in a folder" are rules, not judgment calls, so the app does them itself. The agent only does the sorting.</p>
${await h.code('flatten.js', { title: 'lib/organize.mjs · flatten()', extra: 'tall' })}
${await h.code('sweep.js', { title: 'lib/organize.mjs · sweepLeftovers()' })}

<h2>Streaming the run to the page</h2>
<p><code>session.send()</code> returns a stream of events. The server turns the ones that matter (tool started, tool finished, model waiting, final text) into small JSON events and writes them to the browser as they happen.</p>
${await h.code('new-session.js', { title: 'server.mjs · one session per run' })}
<p>The page upserts one row per <code>callId</code>. Events can arrive out of order, so a finished row never goes back to "running".</p>
${await h.code('ui-tool-event.js', { title: 'public/app.js · rendering a tool row', extra: 'tall' })}

<h2>What v1 did on a real model</h2>
<div class="stats">
  <div class="stat"><b>41</b><span>tool calls (gpt-6-luna)</span></div>
  <div class="stat"><b>6</b><span>category folders created</span></div>
  <div class="stat"><b>0</b><span>files left at the root</span></div>
</div>
${h.callout('warn', 'What v1 did not handle', '<p>v1 happily read <code>.env</code> and sent its contents to the model, and it could file a key file anywhere. Fixing that is v2.</p>')}
`,
};

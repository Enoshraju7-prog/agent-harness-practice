export default {
  slug: 'index', order: 0, section: 'Getting started', nav: 'Introduction', icon: 'book',
  title: 'File Organizer agent harness',
  description: 'A local web app where an LLM agent tidies a messy folder. It is built in three versions: the harness, then guardrails, then memory. Each version is explained here with its prompt, its architecture and real tool calls.',
  body: async h => `
<p>This project is a hands-on study of <strong>agent harnesses</strong>, the code around a language model that gives it tools, runs its loop, keeps it safe and lets it remember. It follows the three practice tasks of a course on agent harnesses and builds each one with the <strong>OpenWorker Harness SDK</strong> and a coding agent.</p>
<p>The finished app has a folder box and an <strong>Organize</strong> button. Press it and the app flattens the folder. Then an agent reads the files, makes category folders and moves every file into one. You watch each tool call appear live. Along the way the agent may ask you to approve a move, or ask how you like things organized. It remembers your answer next time.</p>

${h.img('04-full-run.png', 'The File Organizer after a complete run', 'One complete run of the local app: the preference question, four approval cards (one denied), and the result tree. The screenshots on this site were taken with a deterministic test model, the <code>Mock · mock-organizer</code> pill, so every run is identical. The same code runs with OpenAI <code>gpt-6-luna</code>.', 'tall')}

<h2>What you build</h2>
<div class="cards">
  <a class="card" href="/v1-harness">${h.icon('loop')}<div class="ver">V1 · THE HARNESS</div><b>An agent with five tools</b><span>List, read, create a folder, remove an empty folder, move. The UI streams every tool call.</span></a>
  <a class="card" href="/v2-guardrails">${h.icon('shield')}<div class="ver">V2 · GUARDRAILS</div><b>Secrets never reach the model</b><span>Block <code>.env</code> and <code>*.key</code> reads, redact API keys, and require approval for every move into Confidential/.</span></a>
  <a class="card" href="/v3-memory">${h.icon('brain')}<div class="ver">V3 · MEMORY</div><b>It asks once, then remembers</b><span>Multiple-choice questions in the page. Your answer is saved and reused for every later folder.</span></a>
</div>

<h2>How a run flows</h2>
<p>Only the part that needs judgment ("which folder does this file belong in?") is given to the model. Flattening the folder and the final safety sweep are plain code that always behaves the same.</p>
${h.d.phases()}

<h2>Map of this site</h2>
<div class="table-wrap"><table>
<tr><th>Page</th><th>What you learn</th></tr>
<tr><td><a href="/setup">Set up and run</a></td><td>Install the SDK skill, add a key, start the app, reset the test folders.</td></tr>
<tr><td><a href="/architecture">Architecture</a></td><td>Browser ⇄ Node server ⇄ Rust harness runtime ⇄ model, and which file does what.</td></tr>
<tr><td><a href="/v1-harness">v1</a> · <a href="/v2-guardrails">v2</a> · <a href="/v3-memory">v3</a></td><td>The prompt for each version, the SDK features it uses, and the real code.</td></tr>
<tr><td><a href="/full-run">One full run</a></td><td>Every step of one Organize click, with screenshots and the numbers.</td></tr>
<tr><td><a href="/tool-calls">Tool calls &amp; redaction</a></td><td>One <code>read_file</code> traced from the model's request to what the model finally sees.</td></tr>
<tr><td><a href="/state">.openworker-state</a></td><td>Where sessions, agent versions and memories live on disk.</td></tr>
<tr><td><a href="/prompts">Prompt log</a></td><td>Every prompt used to build this, in order.</td></tr>
<tr><td><a href="/takeaways"><strong>What I learned</strong></a></td><td>The whole project in plain words, plus a checklist for the next harness. Start here if you only read one page.</td></tr>
<tr><td><a href="/tic-tac-toe">Tic-tac-toe</a> → <a href="/research-agent">Research</a> → <a href="/bigger-projects">Bigger projects</a></td><td>Where to go next, from a one-tool game to a company knowledge base.</td></tr>
</table></div>

<h2>Follow along</h2>
<ol class="steps">
  <li><strong>Read the architecture first</strong>The rest makes sense once you see that the model never touches your files. It only asks; your code acts.</li>
  <li><strong>Go version by version</strong>Each version adds one idea: tools, then safety, then memory. The prompt that produced each one is on its page.</li>
  <li><strong>Trace one full run</strong>The walkthrough pages show real events, real tool results and the redacted text the model received.</li>
  <li><strong>Build the next one yourself</strong>Start with tic-tac-toe. It needs one tool and no API besides the model.</li>
</ol>
${h.callout('tip', 'Safety first, always', '<p>The organizer only works on folders inside the project, such as <code>test_downloads/</code>, never your real <code>~/Downloads</code>. Run <code>./reset.sh</code> after each run to get the messy folders back.</p>')}
`,
};

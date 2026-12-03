export default {
  slug: 'full-run', order: 20, section: 'Walkthrough', nav: 'One full run', icon: 'play',
  title: 'One full run, step by step',
  description: 'Everything that happens after one click on Organize: 27 messy files, one question, two blocked reads, three redacted keys, four approvals, 59 tool calls, and an organized folder.',
  body: async h => `
${h.callout('', 'About these screenshots', '<p>They were captured from the real local app, driven by a <strong>deterministic test model</strong> (<code>MOCK_MODEL_URL</code>). It makes the same decisions every time and costs nothing. Every event, card and number comes from the real server, tools and SDK. Only the model\'s choices are scripted. With <code>gpt-6-luna</code>, the folders and the number of calls differ from run to run.</p>')}

<div class="stats">
  <div class="stat"><b>27</b><span>files in test_downloads/</span></div>
  <div class="stat"><b>59</b><span>agent tool calls</span></div>
  <div class="stat"><b>1</b><span>question asked</span></div>
  <div class="stat"><b>2</b><span>reads blocked</span></div>
  <div class="stat"><b>3</b><span>keys redacted</span></div>
  <div class="stat"><b>4</b><span>approvals (1 denied)</span></div>
</div>

<h2>The run in order</h2>
<ol class="steps">
  <li><strong>Click Organize</strong>The page sends <code>POST /api/organize { directory: "test_downloads/" }</code> and keeps the response open as an event stream.</li>
  <li><strong>Folder check</strong><code>resolveTarget()</code> confirms the folder is inside the project and not protected.</li>
  <li><strong>Flatten (app)</strong>5 nested files move to the root and 4 empty folders are removed. No model is involved.</li>
  <li><strong>Session starts</strong><code>agent.newSession({ workspace, ...SAFETY })</code>, then <code>session.send("Organize the files…")</code>.</li>
  <li><strong>Recall</strong>The agent calls <code>memory_search("")</code> and <code>list_directory(".")</code>. Memory is empty.</li>
  <li><strong>Question</strong><code>ask_user</code>: kids/family trips, Travel or Family? The run pauses and the green card appears. You pick Family.</li>
  <li><strong>Remember</strong><code>memory_remember("Kids and family trip files go in Family")</code>.</li>
  <li><strong>Read everything readable</strong>One step, many parallel <code>read_file</code> calls. <code>.env</code> and <code>dev-signing.key</code> are blocked by the hook. <code>my-api-keys.txt</code> and <code>project-notes.md</code> come back flagged, with their keys redacted.</li>
  <li><strong>Create folders</strong>Archives, Code, Data, Documents, Family, Images, Travel.</li>
  <li><strong>Move</strong>Every file gets a <code>move_file</code>, except confidential ones, which get <code>move_to_confidential</code>. Each of those pauses for approval: three approved, <code>dev-signing.key</code> denied.</li>
  <li><strong>Confirm</strong><code>list_directory(".")</code> again. The model replies with a summary, so the loop ends.</li>
  <li><strong>Safety sweep (app)</strong>The one file still at the root, the denied key, moves to <code>Other/</code>.</li>
  <li><strong>Done</strong>The server sends the final tree. The page renders it and marks any never-run calls "not run".</li>
</ol>

<h2>1 · The question</h2>
${h.img('02-question-card.png', 'Question card', 'Flatten has finished ("5 files moved up, 4 folders removed"). The agent is paused on <code>ask_user</code>.')}

<h2>2 · Approvals</h2>
${h.img('03-approval-card.png', 'Approval card', 'Your answer is recorded (✓ You chose: Family). Now the first <code>move_to_confidential</code> waits for you.')}

<h2>3 · The agent's tool calls</h2>
${h.img('07-activity-agent.png', 'Agent tool calls', 'Top of the agent phase: memory and question calls (🧠), the saved rule, then the two blocked reads (🛡).', 'narrow')}
${h.img('09-redaction.png', 'Redacted reads', 'Further down: the two files whose API keys were redacted before the model saw them.', 'narrow')}

<h2>4 · The result</h2>
${h.img('06-result.png', 'Agent summary and result tree', 'Nine folders, nothing left at the root. <code>Confidential/</code> holds the three approved files; <code>Other/</code> holds the denied one.', 'narrow')}

<h2>The event stream behind it</h2>
<p>This is what the page actually receives: one JSON object per line. Everything on screen is built from these.</p>
${await h.code('ex-sse-events.json', { lang: 'json' })}

<h2>The full page</h2>
${h.img('04-full-run.png', 'The full page after the run', 'The whole page after the run. Click to open it at full size.', 'tall')}
`,
};

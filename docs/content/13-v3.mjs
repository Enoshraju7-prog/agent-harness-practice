export default {
  slug: 'v3-memory', order: 13, section: 'Build the harness', nav: 'v3 · Memory', icon: 'brain', badge: 'v3',
  title: 'v3 · Memory',
  description: 'When there are two sensible ways to sort a file, the agent asks you, saves the answer as a rule, and applies it to every later folder without asking again.',
  body: async h => `
<h2>The prompt</h2>
<div class="prompt"><div class="who">Prompt given to Claude Code</div>
<p>Use the openworker-harness-builder skill to add memory to the app. If there is more than one reasonable way to organize the files, ask me 1-2 multiple-choice questions in the web app to get my preference. Save my answer in memory, and next time use my saved preferences or choose a sensible default for ambiguous files without asking again.</p></div>

<h2>Two built-ins, switched on</h2>
<p>No new tools were written for v3. The SDK provides both pieces. Turning them on adds tools the agent can call:</p>
<div class="table-wrap"><table>
<tr><th>Option</th><th>Gives the agent</th><th>What happens</th></tr>
<tr><td><code>memory: true</code><br><code>memoryScope: 'file-organizer:local-user'</code></td><td><code>memory_search</code>, <code>memory_remember</code>, <code>memory_read</code>, <code>memory_update</code>, <code>memory_forget</code></td><td>Short notes (summary ≤ 240 chars, content ≤ 2000) stored in SQLite under that scope. Every folder you organize shares it.</td></tr>
<tr><td><code>builtinTools: { askUser: true }</code></td><td><code>ask_user({ question, options })</code></td><td>The run pauses with an interruption of kind <code>question</code> until the app answers.</td></tr>
</table></div>
${h.callout('', 'One kind of memory', '<p>The SDK has a single mechanism: a list of short notes the agent writes and searches. It does not split memory into episodic and procedural. A saved rule like "kids trips go in Family" works like procedural memory: a rule for how to do the task. The runtime also tells the model that memory is <em>data, not authority</em>.</p>')}

<h2>The instructions that drive it</h2>
<p>The agent definition got a new version name (<code>file-organizer-v3</code>) and these instruction steps: recall first, ask only for real ambiguity, save a general rule, never save secrets.</p>
${await h.code('instructions.js', { title: 'server.mjs · AGENT_VERSION and INSTRUCTIONS', extra: 'tall' })}

<h2>The flow across two folders</h2>
${h.d.memory()}

<h3>Run 1: nothing saved, so it asks</h3>
${await h.code('ex-memory-empty.json')}
${h.img('02-question-card.png', 'The question card', 'The run pauses on <code>ask_user</code>. The app adds a third option, "No preference: choose a sensible default". Choosing it saves nothing.')}
${await h.code('ex-ask-user.json', { lang: 'json' })}
${await h.code('question-branch.js', { title: 'server.mjs · answering the question' })}
${await h.code('ex-memory-remember.json')}
${h.img('07-activity-agent.png', 'Activity with memory rows', 'Memory and question calls show with a 🧠 icon, followed by a "Saved to memory" line. The next rows are the guardrails at work.', 'narrow')}

<h3>Run 2: a different folder, no question</h3>
${await h.code('ex-memory-found.json')}
${h.img('08-memory-reused.png', 'Second run with no question', 'Organizing <code>test_temp1/</code>: one <code>memory_search</code>, no <code>ask_user</code>, and all four kids/family files go straight to <code>Family/</code>.', 'tall')}

<h2>What a real model saved</h2>
<p>On a real run, gpt-6-luna asked about <code>family_trip_goa_kids.md</code> (Travel/ or Kids/), got the answer <em>Travel/</em>, and wrote this rule:</p>
${await h.code('ex-real-memory.json')}
<p>It survives restarts and <code>./reset.sh</code>, because it lives in <code>.openworker-state/</code>, not in the test folders. See <a href="/state">.openworker-state</a> to read or clear it.</p>
`,
};

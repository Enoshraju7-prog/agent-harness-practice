export default {
  slug: 'bigger-projects', order: 32, section: 'Going further', nav: 'Bigger projects', icon: 'building',
  title: 'Bigger projects',
  description: 'The same building blocks (tools, guardrails, approvals, memory), now at product size: a company knowledge base you can talk to, and four more ideas ranked by difficulty.',
  body: async h => `
<h2>Flagship: a company knowledge base</h2>
<p>An internal handbook site where policies are organized by department and people can ask questions in everyday words. Editors keep it current. An agent answers from the handbook with citations, and drafts page updates that a person approves.</p>
${h.d.knowledgeBase()}
<h3>How it maps to what you built</h3>
<div class="table-wrap"><table>
<tr><th>File Organizer</th><th>Knowledge base</th></tr>
<tr><td><code>list_directory</code>, <code>read_file</code></td><td><code>search_docs</code> (semantic search), <code>read_page</code>, <code>list_people</code></td></tr>
<tr><td>Redact API keys</td><td>Redact salaries, personal phone numbers and HR case notes before the model sees them</td></tr>
<tr><td>Approve moves into Confidential/</td><td>Approve every agent-drafted page edit before it is published</td></tr>
<tr><td>Remember sorting preferences</td><td>Remember the asker's team and role to rank answers</td></tr>
<tr><td>Local app</td><td>Deployed: the site and API on Vercel, the content in a headless CMS</td></tr>
</table></div>
<h3>Build order</h3>
<ol class="steps">
  <li><strong>Docs site first</strong>A static handbook (a Fumadocs or Next.js docs template) with one page per policy, grouped by department. No AI yet.</li>
  <li><strong>Content backend</strong>Move pages into a headless CMS so non-developers can edit them.</li>
  <li><strong>Semantic search</strong>Index page chunks with embeddings; build <code>search_docs</code> on top.</li>
  <li><strong>"Ask the handbook" agent</strong>A harness with read-only tools, required citations and an "I don't know" rule.</li>
  <li><strong>Guarded write path</strong>A <code>draft_edit</code> tool behind approvals, so an editor accepts or rejects each change.</li>
</ol>

<h2>More ideas, easiest first</h2>
<div class="cards">
  <div class="card">${h.icon('message')}<div class="ver">EASY</div><b>Inbox triage</b><span>Label and summarize emails. Tools: list, read, label. Guardrail: drafts only; sending needs approval. Memory: who is important to you.</span></div>
  <div class="card">${h.icon('code')}<div class="ver">MEDIUM</div><b>Pull-request reviewer</b><span>Read a diff, run tests, comment. Guardrail: never push; secret scan on outputs. Memory: the team's style rules.</span></div>
  <div class="card">${h.icon('database')}<div class="ver">MEDIUM</div><b>Personal finance sorter</b><span>Categorize statement CSVs. Guardrail: account numbers redacted; read-only. Memory: your category rules.</span></div>
  <div class="card">${h.icon('layers')}<div class="ver">HARD</div><b>Lab-notes assistant</b><span>For electronics work: read datasheets and your notes, answer with page citations, and keep a decision log as memory.</span></div>
</div>

<h2>A ladder to climb</h2>
<div class="table-wrap"><table>
<tr><th>Step</th><th>Project</th><th>New idea it adds</th></tr>
<tr><td>1</td><td>File organizer (done)</td><td>Tools, loop, guardrails, approvals, memory</td></tr>
<tr><td>2</td><td>Tic-tac-toe</td><td>Agent drives a UI; rules enforced in the tool</td></tr>
<tr><td>3</td><td>Research agent</td><td>Untrusted web input, citations, limits</td></tr>
<tr><td>4</td><td>Inbox / PR reviewer</td><td>Real accounts, "draft, never send" approvals</td></tr>
<tr><td>5</td><td>Knowledge base</td><td>Deployment, a content backend, semantic search, multiple users</td></tr>
</table></div>
`,
};

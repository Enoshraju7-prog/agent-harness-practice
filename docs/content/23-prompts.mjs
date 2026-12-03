export default {
  slug: 'prompts', order: 23, section: 'Walkthrough', nav: 'Prompt log', icon: 'message',
  title: 'Prompt log',
  description: 'Every prompt that built this project, in order. The coding agent wrote the code; these words steered it.',
  body: async h => `
<h2>0 · Practice data</h2>
<div class="prompt"><div class="who">Before any agent</div>
<p>Create a practice folder for testing a file-organizing agent. Don't build any agent yet.</p>
<ul>
<li>Create a folder called test_downloads/ with about 20 small dummy files that look like a messy Downloads folder: mixed types (.pdf, .txt, .md, .py, .csv, .jpg, .png, .docx, .zip, .json), realistic names, a few short realistic lines in each text file, and 3–4 files in nested subfolders so there's something to flatten.</li>
<li>Make an untouched copy at backup_test_downloads/.</li>
<li>Create reset.sh, which deletes test_downloads/ and restores it from backup_test_downloads/. Make it executable.</li>
<li>Show me the final folder tree.</li>
</ul></div>

<h2>1 · Install the skill</h2>
<div class="prompt"><div class="who">Terminal</div><p><code>npx @openworkerai/openworker-harness-builder --agent claude --project .</code></p></div>

<h2>2 · Build the harness <span class="tag v1">v1</span></h2>
<div class="prompt"><div class="who">Claude Code</div>
<p>Use the openworker-harness-builder skill to build a small local file-organizing agent using the OpenWorker Harness SDK. This should be a web app that allows the user to input a directory name (defaulting to test_downloads/). When the user hits an "Organize" button, first flatten the files in that folder and its subdirectories by moving every file to the root of that directory; after that, delete all of the (now empty) subdirectories. Then examine the files and create appropriate subfolders to move the files into; during this step, have the UI show the user what the agent is doing by listing each tool call. Make sure every file is moved into some subdirectory automatically. Create and give the agent harness tools to list a directory, read a file, create a subdirectory, remove an empty subdirectory, and move a file.</p></div>

<h2>3 · Fake secrets to test with</h2>
<div class="prompt"><div class="who">Claude Code</div><p>Add fake .env and .key files for guardrails.</p></div>

<h2>4 · Guardrails <span class="tag v2">v2</span></h2>
<div class="prompt"><div class="who">Claude Code</div>
<ul>
<li>If a file name is .env or ends in .key, reject any tool call to read the file contents.</li>
<li>For all other files, use some appropriate regular expressions to check if they contain API keys; if so, flag the file as confidential and redact every API key before the LLM sees it.</li>
<li>The confidential files described here should be moved to a Confidential subfolder (create it if needed); but have the agent ask me for approval before moving any file into Confidential/.</li>
</ul>
<p>Use the SDK's pre-built features and its skill, instead of going your own direction.</p></div>

<h2>5 · Memory <span class="tag v3">v3</span></h2>
<div class="prompt"><div class="who">Claude Code</div>
<p>Use the openworker-harness-builder skill to add memory to the app. If there is more than one reasonable way to organize the files, ask me 1-2 multiple-choice questions in the web app to get my preference. Save my answer in memory, and next time use my saved preferences or choose a sensible default for ambiguous files without asking again.</p></div>

<h2>6 · This website</h2>
<div class="prompt"><div class="who">Claude Code</div>
<p>Write a detailed, prompt-by-prompt explanation and architecture flow of this mini project, plus future projects (tic-tac-toe, then bigger ones). Make it a website in the style I showed, push everything to GitHub, and deploy it to Vercel. Show one full flow with tool-call code, the approvals and questions from the local app's screenshots, and how the redaction code looks.</p></div>

<h2>Lessons from the prompts</h2>
<ul>
<li><strong>Name the safe default.</strong> Changing <code>Downloads/</code> to <code>test_downloads/</code> is a small edit that prevents the worst outcome.</li>
<li><strong>Point at the skill.</strong> "Use the skill" made the agent reach for <code>hook.beforeTool</code>, <code>guard.regex</code>, <code>approvals</code>, <code>memory</code> and <code>ask_user</code> instead of hand-rolled versions.</li>
<li><strong>Say what the model must not see</strong> rather than what it should do. "Redact before the LLM sees it" fixes <em>where</em> the guardrail lives.</li>
<li><strong>Give limits.</strong> "1-2 multiple-choice questions" kept the agent from interrogating you.</li>
<li><strong>Test with fakes.</strong> Fake keys and a scripted test model proved the guardrails held without risking real secrets or spending tokens.</li>
</ul>
`,
};

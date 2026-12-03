export default {
  slug: 'tool-calls', order: 21, section: 'Walkthrough', nav: 'Tool calls & redaction', icon: 'code',
  title: 'Tool calls and redaction, in code',
  description: 'Follow one read_file from the model\'s request, through the hook, your tool and the redactor, to the exact text the model receives. Then follow a blocked call and an approved one.',
  body: async h => `
<h2>A · The model asks</h2>
<p>The model never runs anything. It returns <em>tool calls</em>: a tool name and JSON arguments, often several in one step. Your tools are named <code>files.read_file</code>; models see them as <code>files__read_file</code>.</p>
${await h.code('ex-model-call.json')}

<h2>B · The file on disk</h2>
<p>A practice file with two fake keys:</p>
${await h.code('ex-file-on-disk.txt', { lang: 'text' })}

<h2>C · Hook: allowed</h2>
<p>The <code>block-secret-files</code> hook sees <code>my-api-keys.txt</code>. It isn't <code>.env</code> or <code>*.key</code>, so it returns <code>{ action: 'allow' }</code>.</p>

<h2>D · Your tool runs</h2>
<p><code>read_file</code> checks the path, reads the text and calls <code>flag()</code>, which counts the keys with the same patterns the redactor uses.</p>
${await h.code('read-file.js', { title: 'lib/file-tools.mjs · read_file' })}

<h2>E · Before and after the guardrail</h2>
<p>This is the core of guardrail 2. The red block never leaves your process. The green block is what goes into the model&#39;s context.</p>
<div class="compare">
${await h.code('ex-tool-returned.json', { extra: 'before' })}
${await h.code('ex-model-saw.json', { extra: 'after' })}
</div>
<p>The rule that did it:</p>
${h.raw(`guardrails: {
  toolResults: [{
    tools: ['files.read_file'],
    rules: API_KEY_PATTERNS.map(p => guard.regex({
      name: \`redact-\${p.name}\`, pattern: p.pattern,
      action: 'redact', replacement: '[REDACTED API KEY]',
    })),
  }],
}`, 'js', 'server.mjs · the redaction rule')}

<h2>F · A blocked call</h2>
<p>For <code>read_file(".env")</code> the hook returns <code>block</code>. The tool never executes and no bytes are read. The model receives the hook's feedback as a failed tool result:</p>
${await h.code('ex-blocked.json')}

<h2>G · An approved call</h2>
<p><code>move_to_confidential</code> is in the approvals list, so the harness stops the run with an interruption. The server forwards it to the page, waits for your click, answers, and resumes from a checkpoint. It is the same run, not a new message.</p>
${await h.code('run-loop.js', { title: 'server.mjs · the run loop (stream → interruptions → resume)', extra: 'tall' })}
${await h.code('answer-endpoints.js', { title: 'server.mjs · the endpoints the cards call' })}
${h.callout('tip', 'Safe defaults', '<p>Closing the page, pressing Stop or losing the connection resolves every pending approval as <strong>deny</strong>, and every pending question as stopped. Nothing is approved automatically.</p>')}

<h2>H · The page renders it</h2>
${await h.code('ui-question.js', { title: 'public/app.js · the question card' })}
`,
};

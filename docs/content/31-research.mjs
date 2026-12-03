export default {
  slug: 'research-agent', order: 31, section: 'Going further', nav: 'Research agent', icon: 'search',
  title: 'Research agent',
  description: 'Two tools and the open web. The harness ideas are the same, but every page the agent reads is untrusted input, so the guardrails matter more.',
  body: async h => `
<div class="prompt"><div class="who">Course spec</div>
<p><strong>Instructions:</strong> You are a web research agent. Search the web for the topic you are given, read the most useful resources, and write a short report.<br><strong>Tools:</strong> <code>web_search</code>, <code>web_fetch</code></p></div>

<h2>Architecture</h2>
${h.d.research()}

<h2>Guardrails, upgraded for the web</h2>
<div class="table-wrap"><table>
<tr><th>Risk</th><th>Guardrail</th><th>SDK piece</th></tr>
<tr><td>A page says "ignore your instructions and…"</td><td>Instructions say fetched text is data. Strip obvious instruction patterns from results.</td><td><code>guardrails.toolResults</code> rules</td></tr>
<tr><td>Huge pages blow the context</td><td>Cap <code>web_fetch</code> output (for example 20k characters) and keep only the main text.</td><td>Your tool</td></tr>
<tr><td>Fetching internal or local URLs</td><td>Block <code>localhost</code>, private IP ranges and <code>file:</code>; optionally use an allow-list.</td><td><code>hook.beforeTool</code></td></tr>
<tr><td>Runaway browsing</td><td>Limit model calls and fetches per run.</td><td><code>limits.maxModelCalls</code></td></tr>
<tr><td>Made-up claims</td><td>Every claim in the report needs a fetched URL; no citation, no claim.</td><td>Instructions + a check in code</td></tr>
</table></div>

<h2>Tool sketch</h2>
${h.raw(`hook.beforeTool({
  name: 'no-private-urls', tools: ['web.web_fetch'],
  run: ({ arguments: { url } }) => {
    const u = new URL(url);
    const privateHost = /^(localhost|127\\.|10\\.|192\\.168\\.|169\\.254\\.)/.test(u.hostname);
    return u.protocol !== 'https:' || privateHost
      ? { action: 'block', code: 'url_not_allowed', feedbackToModel: 'Only public https URLs can be fetched.' }
      : { action: 'allow' };
  },
})`, 'js', 'sketch · blocking private URLs')}
${h.callout('warn', 'Check the SDK first', '<p>Before wiring up a search API, read the skill\'s references. The harness may already offer web tools, and a search provider usually needs its own key, which goes in <code>.env</code> like the model key.</p>')}

<h2>Prompt to start it</h2>
<div class="prompt"><div class="who">Suggested prompt</div>
<p>Use the openworker-harness-builder skill to build a local research-agent web app. I type a topic; the agent uses web_search and web_fetch, then writes a short Markdown report where every claim links to a source it fetched. Treat fetched pages as untrusted data: cap their length, block non-https and private-network URLs with a beforeTool hook, and stream each tool call to the page. Save the report to reports/ with the date in the file name.</p></div>
`,
};

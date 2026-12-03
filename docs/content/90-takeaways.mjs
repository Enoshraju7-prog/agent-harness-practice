import { markdown } from '../lib/markdown.mjs';

// Rendered from LEARNINGS.md at the repo root (copied into snippets/ by sync-snippets.mjs).
export default {
  slug: 'takeaways', order: 90, section: 'Takeaways', nav: 'What I learned', icon: 'lightbulb',
  title: 'What I learned building an agent harness',
  description: 'The whole project in plain words, step by step: what a harness is, how a tool call really flows, how to keep the LLM away from your keys, and a checklist for the next build.',
  body: async h => {
    const src = await h.snippetFile('learnings.md');
    // Drop the file's own title and intro line: the page header already shows them.
    const body = src.replace(/^# .*\n+(?:.*\n)+?---\n/, '');
    let html = markdown(body);
    // Put the trust diagram right under section 5.
    html = html.replace(/(<h2>5\. [^<]*<\/h2>)/, `$1${h.d.trust()}`);
    html = html.replace(/(<h2>3\. [^<]*<\/h2>)/, `$1${h.d.loop()}`);
    return html + `<p class="muted">This page is generated from <a href="https://github.com/Enoshraju7-prog/agent-harness-practice/blob/main/LEARNINGS.md"><code>LEARNINGS.md</code></a> in the repo.</p>`;
  },
};

export default {
  slug: 'deploy', order: 33, section: 'Going further', nav: 'Ship it', icon: 'rocket',
  title: 'Ship it: GitHub and Vercel',
  description: 'The code is on GitHub and this documentation site is on Vercel. The organizer itself stays local, and here is why.',
  body: async h => `
<h2>What is where</h2>
<div class="table-wrap"><table>
<tr><th>Piece</th><th>Where</th><th>Why</th></tr>
<tr><td>App code (<code>server.mjs</code>, <code>lib/</code>, <code>public/</code>)</td><td>GitHub</td><td>Versioned, reviewable, cloneable.</td></tr>
<tr><td>Practice data (<code>backup_test_downloads/</code>, <code>backup_test_temp1/</code>)</td><td>GitHub</td><td><code>reset.sh</code> rebuilds the working folders from these. All keys inside are fake.</td></tr>
<tr><td>This site (<code>docs/</code>)</td><td>GitHub → Vercel</td><td>Static HTML built by <code>node build.mjs</code>, with no dependencies.</td></tr>
<tr><td><code>.env</code>, <code>.openworker-state/</code>, <code>node_modules/</code>, working test folders</td><td>Only on your machine</td><td>Keys, run history and memories are private; the rest is regenerated.</td></tr>
</table></div>

<h2>Why the organizer is not deployed</h2>
<ul>
<li>Its tools move <strong>files on your own disk</strong>. A server in the cloud would be organizing its own disk, not yours.</li>
<li>The harness runs as a <strong>native subprocess with a state folder</strong>, which needs a long-running server, not a short-lived serverless function.</li>
<li>For a hosted harness app, the skill's <em>Railway</em> reference describes the deployment: one Node service serving the page and the API, with the managed Rust runtime alongside.</li>
</ul>

<h2>How this site is built</h2>
${h.raw(`docs/
├── build.mjs          # content/*.mjs → dist/*.html (+ search.json)
├── sync-snippets.mjs  # copies real code excerpts from the app into snippets/
├── content/           # one module per page
├── snippets/          # code + real payload examples shown on the pages
├── lib/               # highlighter, SVG diagrams
├── static/            # styles.css, site.js, screenshots
└── vercel.json        # build: node build.mjs → dist, clean URLs`, 'text', 'docs/')}
${h.raw(`cd docs
node sync-snippets.mjs   # after changing the app code
node build.mjs           # writes dist/
node serve.mjs           # preview at http://localhost:4321 (clean URLs)`, 'sh', 'terminal')}

<h2>Taking screenshots the same way</h2>
<p>The screenshots were taken by a small script that drives headless Chrome over the DevTools protocol, with no packages. It runs against the app started with a test model and a throwaway state folder: it clicks Organize, answers the question, approves or denies each card, and captures each stage at 2× resolution.</p>
`,
};

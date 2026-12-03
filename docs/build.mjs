// Static site generator for the docs (no dependencies).
//   node build.mjs          → writes dist/
// Pages live in content/*.mjs; code excerpts in snippets/ (see sync-snippets.mjs).
import { readFile, writeFile, mkdir, readdir, cp, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { highlight, dedent, escape } from './lib/highlight.mjs';
import * as diagrams from './lib/diagrams.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = join(ROOT, 'dist');
const SITE = {
  name: 'Harness Lab',
  tagline: 'Build an agent harness, step by step',
  repo: 'https://github.com/Enoshraju7-prog/agent-harness-practice',
};
const SECTIONS = ['Getting started', 'Build the harness', 'Walkthrough', 'Going further', 'Takeaways'];

const ICONS = {
  book: '<path d="M2 4.5A1.5 1.5 0 0 1 3.5 3H8v15H3.5A1.5 1.5 0 0 1 2 16.5zM18 4.5A1.5 1.5 0 0 0 16.5 3H12v15h4.5a1.5 1.5 0 0 0 1.5-1.5z"/><path d="M8 3c1 0 2 .7 2 2v13M12 3c-1 0-2 .7-2 2"/>',
  terminal: '<path d="m4 6 4 4-4 4M10 15h6"/>',
  layers: '<path d="m10 2 8 4-8 4-8-4z"/><path d="m2 10 8 4 8-4M2 14l8 4 8-4"/>',
  loop: '<path d="M16 7a7 7 0 1 0 1.5 5"/><path d="M17 2v5h-5"/>',
  shield: '<path d="M10 2 3 5v5c0 4 3 7 7 8 4-1 7-4 7-8V5z"/><path d="m7 10 2 2 4-4"/>',
  brain: '<path d="M7 4a3 3 0 0 0-3 3v1a3 3 0 0 0 0 5v1a3 3 0 0 0 6 0V4a3 3 0 0 0-3 0zM13 4a3 3 0 0 1 3 3v1a3 3 0 0 1 0 5v1a3 3 0 0 1-6 0"/>',
  play: '<circle cx="10" cy="10" r="8"/><path d="m8 7 5 3-5 3z"/>',
  code: '<path d="m7 6-4 4 4 4M13 6l4 4-4 4"/>',
  database: '<ellipse cx="10" cy="5" rx="7" ry="2.5"/><path d="M3 5v10c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V5M3 10c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>',
  message: '<path d="M3 4h14v10H8l-4 3v-3H3z"/>',
  grid: '<rect x="3" y="3" width="14" height="14" rx="2"/><path d="M8 3v14M12 3v14M3 8h14M3 12h14"/>',
  search: '<circle cx="9" cy="9" r="5.5"/><path d="m13 13 4 4"/>',
  rocket: '<path d="M11 3c3 0 6 3 6 6l-6 6-2-2-2-2zM7 11l-3 1-1 4 4-1 1-3M12 8h.01"/>',
  building: '<rect x="4" y="2" width="12" height="16" rx="1"/><path d="M8 6h1M11 6h1M8 9h1M11 9h1M8 12h1M11 12h1M9 18v-3h2v3"/>',
  lightbulb: '<path d="M7 14h6M8 17h4M10 2a6 6 0 0 0-3.5 10.9V14h7v-1.1A6 6 0 0 0 10 2z"/>',
  home: '<path d="m3 9 7-6 7 6v8a1 1 0 0 1-1 1h-4v-5H8v5H4a1 1 0 0 1-1-1z"/>',
  github: '<path d="M10 2a8 8 0 0 0-2.5 15.6c.4 0 .5-.2.5-.4v-1.5c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.2 1.9.9 2.3.7.1-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.2 0-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8a7.6 7.6 0 0 1 4 0c1.5-1 2.2-.8 2.2-.8.4 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.2 0 3.1-1.9 3.8-3.6 4 .3.3.5.8.5 1.5v2.2c0 .2.1.5.6.4A8 8 0 0 0 10 2"/>',
};
const icon = (name, cls = 'icon') => `<svg class="${cls}" viewBox="0 0 20 20" aria-hidden="true">${ICONS[name] ?? ''}</svg>`;

const slugify = s => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- helpers available to every page as `h` ----------
async function makeHelpers() {
  const snippet = async name => {
    const raw = await readFile(join(ROOT, 'snippets', name), 'utf8');
    const nl = raw.indexOf('\n');
    return { source: raw.slice(0, nl), code: dedent(raw.slice(nl + 1)) };
  };
  const langOf = name => name.endsWith('.json') ? 'json' : name.endsWith('.sh') ? 'sh' : name.endsWith('.txt') ? 'text' : 'js';
  const block = (code, lang, title, extra = '') =>
    `<div class="code ${['json', 'text'].includes(lang) ? 'wrap' : ''} ${extra}"><div class="code-head"><span class="code-title">${escape(title)}</span><span class="code-lang">${lang}</span><button class="copy" type="button" aria-label="Copy code">Copy</button></div><pre><code>${highlight(code, lang)}</code></pre></div>`;
  return {
    code: async (name, { title, lang, extra } = {}) => {
      const s = await snippet(name);
      return block(s.code, lang ?? langOf(name), title ?? s.source, extra);
    },
    raw: (code, lang = 'js', title = '') => block(dedent(code), lang, title),
    img: (file, alt, caption = '', cls = '') =>
      `<figure class="shot ${cls}"><a href="/images/${file}" class="zoom" aria-label="Open full size: ${escape(alt)}"><img src="/images/${file}" alt="${escape(alt)}" loading="lazy"></a>${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`,
    callout: (kind, title, html) =>
      `<div class="callout ${kind}"><div class="callout-title">${title}</div><div>${html}</div></div>`,
    d: diagrams,
    icon,
    snippetFile: name => readFile(join(ROOT, 'snippets', name), 'utf8'),
  };
}

// ---------- layout ----------
function sidebar(pages, current) {
  let html = `<a class="home-link${current.slug === 'index' ? ' active' : ''}" href="/">${icon('home')}Home</a>`;
  for (const section of SECTIONS) {
    const items = pages.filter(p => p.section === section);
    if (!items.length) continue;
    html += `<div class="nav-group"><div class="nav-title">${section}</div>`;
    for (const p of items) {
      if (p.slug === 'index') continue;
      html += `<a href="/${p.slug}" class="${p.slug === current.slug ? 'active' : ''}">${icon(p.icon)}<span>${p.nav ?? p.title}</span>${p.badge ? `<em class="badge">${p.badge}</em>` : ''}</a>`;
    }
    html += '</div>';
  }
  return html;
}

function page(p, pages, body, toc) {
  const i = pages.indexOf(p);
  const prev = pages[i - 1], next = pages[i + 1];
  const url = p.slug === 'index' ? '/' : `/${p.slug}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(p.title)} · ${SITE.name}</title>
<meta name="description" content="${escape(p.description)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/styles.css">
<script>try{const t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch{}</script>
</head>
<body>
<div class="topbar">
  <button class="menu-btn" type="button" aria-label="Open navigation">${icon('grid')}</button>
  <a class="brand" href="/">${logo()}<span>${SITE.name}</span></a>
  <button class="search-btn small" type="button" aria-label="Search">${icon('search')}</button>
</div>
<aside class="sidebar">
  <div class="sidebar-head">
    <a class="brand" href="/">${logo()}<span>${SITE.name}</span></a>
  </div>
  <button class="search-btn" type="button">${icon('search')}<span>Search</span><kbd>⌘</kbd><kbd>K</kbd></button>
  <nav class="nav">${sidebar(pages, p)}</nav>
  <div class="sidebar-foot">
    <a href="${SITE.repo}" class="foot-link" target="_blank" rel="noopener" aria-label="GitHub repository">${icon('github')}</a>
    <span class="foot-sep"></span>
    <div class="theme-switch" role="group" aria-label="Theme">
      <button type="button" data-theme="light" aria-label="Light theme"><svg viewBox="0 0 20 20" class="icon"><circle cx="10" cy="10" r="3.5"/><path d="M10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2M4 4l1.4 1.4M14.6 14.6 16 16M4 16l1.4-1.4M14.6 5.4 16 4"/></svg></button>
      <button type="button" data-theme="dark" aria-label="Dark theme"><svg viewBox="0 0 20 20" class="icon"><path d="M16.5 12.5A7 7 0 0 1 7.5 3.5a7 7 0 1 0 9 9z"/></svg></button>
    </div>
  </div>
</aside>
<div class="scrim"></div>
<main class="main">
  <article class="article">
    <div class="eyebrow">${escape(p.section)}</div>
    <h1>${p.title}</h1>
    <p class="lead">${p.description}</p>
    ${body}
    <nav class="pager">
      ${prev ? `<a class="prev" href="${prev.slug === 'index' ? '/' : '/' + prev.slug}"><small>Previous</small><span>← ${prev.nav ?? prev.title}</span></a>` : '<span></span>'}
      ${next ? `<a class="next" href="/${next.slug}"><small>Next</small><span>${next.nav ?? next.title} →</span></a>` : '<span></span>'}
    </nav>
    <footer class="foot">Built while learning agent harnesses with the OpenWorker Harness SDK · <a href="${SITE.repo}">source on GitHub</a></footer>
  </article>
  <aside class="toc">
    ${toc.length ? `<div class="toc-title"><svg viewBox="0 0 20 20" class="icon"><path d="M3 5h14M3 10h10M3 15h12"/></svg>On this page</div><ul>${toc.map(h => `<li class="lvl-${h.level}"><a href="#${h.id}">${h.text}</a></li>`).join('')}</ul>` : ''}
  </aside>
</main>
<div class="search-modal" hidden>
  <div class="search-box" role="dialog" aria-label="Search the docs">
    <div class="search-input">${icon('search')}<input type="search" placeholder="Search pages, tools, code…" autocomplete="off" spellcheck="false"><kbd>esc</kbd></div>
    <ul class="search-results"></ul>
  </div>
</div>
<div class="lightbox" hidden><img alt=""></div>
<script src="/site.js" defer></script>
</body>
</html>`;
}

const logo = () => `<svg class="logo" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5l7 7-7 7M9 5l7 7-7 7M15 5l6 7-6 7"/></svg>`;

// ---------- build ----------
await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });
await cp(join(ROOT, 'static'), DIST, { recursive: true });

const files = (await readdir(join(ROOT, 'content'))).filter(f => f.endsWith('.mjs')).sort();
const pages = [];
for (const file of files) {
  const mod = await import(pathToFileURL(join(ROOT, 'content', file)).href);
  pages.push(mod.default);
}
pages.sort((a, b) => a.order - b.order);

const h = await makeHelpers();
const index = [];
for (const p of pages) {
  let body = await p.body(h);
  // Give every h2/h3 an id and collect them for "On this page".
  const toc = [];
  const used = new Set();
  body = body.replace(/<h([23])(\s[^>]*)?>([\s\S]*?)<\/h\1>/g, (all, level, attrs = '', inner) => {
    let id = attrs.match(/id="([^"]+)"/)?.[1] ?? slugify(inner);
    while (used.has(id)) id += '-2';
    used.add(id);
    toc.push({ level: Number(level), id, text: inner.replace(/<[^>]+>/g, '') });
    const rest = attrs.replace(/\s*id="[^"]*"/, '');
    return `<h${level} id="${id}"${rest}><a class="anchor" href="#${id}" aria-hidden="true">#</a>${inner}</h${level}>`;
  });
  const html = page(p, pages, body, toc);
  const out = p.slug === 'index' ? join(DIST, 'index.html') : join(DIST, `${p.slug}.html`);
  await writeFile(out, html);
  const text = body.replace(/<pre[\s\S]*?<\/pre>/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
  index.push({ url: p.slug === 'index' ? '/' : `/${p.slug}`, title: p.nav ?? p.title, section: p.section,
    headings: toc.map(t => ({ id: t.id, text: t.text })), text: text.slice(0, 6000) });
  console.log('built', out.replace(ROOT + '/', ''), `(${toc.length} headings)`);
}
await writeFile(join(DIST, 'search.json'), JSON.stringify(index));
console.log(`done: ${pages.length} pages`);

// Theme switch, ⌘K search, copy buttons, "On this page" highlighting,
// mobile navigation and click-to-zoom screenshots. No dependencies.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// Theme
for (const button of $$('.theme-switch button')) {
  button.addEventListener('click', () => {
    const dark = button.dataset.theme === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
  });
}

// Copy buttons
for (const button of $$('.copy')) {
  button.addEventListener('click', async () => {
    const code = button.closest('.code').querySelector('pre').innerText;
    try { await navigator.clipboard.writeText(code); button.textContent = 'Copied'; }
    catch { button.textContent = 'Press ⌘C'; }
    setTimeout(() => { button.textContent = 'Copy'; }, 1400);
  });
}

// Mobile navigation
$('.menu-btn')?.addEventListener('click', () => document.body.classList.add('nav-open'));
$('.scrim')?.addEventListener('click', () => document.body.classList.remove('nav-open'));

// "On this page": highlight the section being read
const tocLinks = $$('.toc a');
if (tocLinks.length) {
  const headings = tocLinks.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean);
  const update = () => {
    let current = headings[0];
    for (const h of headings) if (h.getBoundingClientRect().top < 120) current = h;
    for (const a of tocLinks) a.classList.toggle('active', a.hash.slice(1) === current?.id);
  };
  addEventListener('scroll', update, { passive: true });
  update();
}

// Screenshot lightbox
const lightbox = $('.lightbox');
for (const link of $$('a.zoom')) {
  link.addEventListener('click', e => {
    e.preventDefault();
    lightbox.querySelector('img').src = link.href;
    lightbox.querySelector('img').alt = link.querySelector('img').alt;
    lightbox.hidden = false;
  });
}
lightbox?.addEventListener('click', () => { lightbox.hidden = true; });

// Search
const modal = $('.search-modal');
const input = $('.search-modal input');
const results = $('.search-results');
let index = null, selected = 0;
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const mark = (text, terms) => terms.reduce((out, term) => out.replace(new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark>$1</mark>'), esc(text));

async function openSearch() {
  modal.hidden = false;
  input.value = '';
  input.focus();
  index ??= await fetch('/search.json').then(r => r.json()).catch(() => []);
  render();
}
function closeSearch() { modal.hidden = true; }

function render() {
  const q = input.value.trim().toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);
  let hits = [];
  if (!terms.length) {
    hits = index.map(p => ({ url: p.url, title: p.title, sub: p.section }));
  } else {
    for (const p of index) {
      const hay = `${p.title} ${p.text}`.toLowerCase();
      if (!terms.every(t => hay.includes(t))) continue;
      const heading = p.headings.find(h => terms.some(t => h.text.toLowerCase().includes(t)));
      const at = p.text.toLowerCase().indexOf(terms[0]);
      const snippet = at >= 0 ? (at > 40 ? '…' : '') + p.text.slice(Math.max(0, at - 40), at + 90) + '…' : p.section;
      const score = (p.title.toLowerCase().includes(q) ? 10 : 0) + (heading ? 4 : 0);
      hits.push({ url: p.url + (heading ? `#${heading.id}` : ''), title: heading ? `${p.title} › ${heading.text}` : p.title, sub: snippet, score });
    }
    hits.sort((a, b) => b.score - a.score);
  }
  selected = 0;
  results.innerHTML = hits.length
    ? hits.slice(0, 12).map((h, i) => `<li><a href="${h.url}" class="${i === 0 ? 'sel' : ''}"><b>${mark(h.title, terms)}</b><small>${mark(h.sub, terms)}</small></a></li>`).join('')
    : '<li class="empty">No results. Try "redaction", "approval" or "memory".</li>';
}

input?.addEventListener('input', render);
input?.addEventListener('keydown', e => {
  const links = $$('a', results);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    links[selected]?.classList.remove('sel');
    selected = (selected + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
    links[selected]?.classList.add('sel');
    links[selected]?.scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter' && links[selected]) {
    location.href = links[selected].href;
  }
});
for (const b of $$('.search-btn')) b.addEventListener('click', openSearch);
modal?.addEventListener('click', e => { if (e.target === modal) closeSearch(); });
addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); modal.hidden ? openSearch() : closeSearch(); }
  if (e.key === 'Escape') { closeSearch(); lightbox.hidden = true; document.body.classList.remove('nav-open'); }
});

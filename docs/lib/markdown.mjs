// Minimal Markdown → HTML for this site's own notes (headings, paragraphs,
// lists, task lists, tables, fenced code, rules, bold/italic/code/links).
import { highlight, escape } from './highlight.mjs';

function inline(text) {
  const codes = [];
  let s = text.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`);
  s = escape(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${u}">${t}</a>`)
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,])/g, (_, pre, u) => `${pre}<a href="${u}">${u.replace(/^https?:\/\//, '')}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${escape(codes[i])}</code>`);
}

const langOf = l => ({ js: 'js', javascript: 'js', json: 'json', bash: 'sh', sh: 'sh' })[l] ?? 'text';

export function markdown(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;
  const isBlockStart = l => /^(#{1,6}\s|```|\s*[-*]\s|\s*\d+\.\s|\||---\s*$)/.test(l);
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    let m;
    if ((m = line.match(/^(#{1,6})\s+(.*)$/))) {
      const level = m[1].length;
      out.push(`<h${level}>${inline(m[2])}</h${level}>`);
      i++;
    } else if (/^---\s*$/.test(line)) {
      out.push('<hr>'); i++;
    } else if ((m = line.match(/^(\s*)```(\w*)/))) {
      const indent = m[1].length, lang = langOf(m[2]);
      const body = [];
      i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) body.push(lines[i++].slice(indent));
      i++;
      out.push(`<div class="code ${lang === 'json' || lang === 'text' ? 'wrap' : ''}"><div class="code-head"><span class="code-title">${lang === 'sh' ? 'terminal' : 'example'}</span><span class="code-lang">${lang}</span><button class="copy" type="button" aria-label="Copy code">Copy</button></div><pre><code>${highlight(body.join('\n'), lang)}</code></pre></div>`);
    } else if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
      const cells = r => r.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const head = cells(rows[0]);
      const body = rows.slice(2).map(cells);
      out.push(`<div class="table-wrap"><table><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr>${body.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</table></div>`);
    } else if (/^\s*([-*]|\d+\.)\s/.test(line)) {
      const ordered = /^\s*\d+\.\s/.test(line);
      const items = [];
      while (i < lines.length) {
        const l = lines[i];
        if (/^([-*]|\d+\.)\s/.test(l)) {
          items.push({ text: l.replace(/^([-*]|\d+\.)\s+/, ''), extra: [] });
          i++;
        } else if (/^\s{2,}\S/.test(l) && items.length) {
          // Indented continuation (e.g. a code block inside a list item).
          const block = [];
          while (i < lines.length && (/^\s{2,}\S/.test(lines[i]) || (!lines[i].trim() && /^\s{2,}\S/.test(lines[i + 1] ?? '')))) block.push(lines[i++]);
          items.at(-1).extra.push(markdown(block.map(x => x.replace(/^ {1,3}/, '')).join('\n')));
        } else break;
      }
      const task = items.every(it => /^\[[ x]\]\s/.test(it.text));
      const lis = items.map(it => {
        const text = task ? it.text.replace(/^\[([ x])\]\s/, (_, x) => `<span class="check${x === 'x' ? ' on' : ''}"></span>`) : it.text;
        return `<li>${task ? text.replace(/(<span[^>]*><\/span>)(.*)/, (_, box, rest) => box + inline(rest)) : inline(text)}${it.extra.join('')}</li>`;
      }).join('');
      out.push(ordered ? `<ol class="steps md">${lis}</ol>` : `<ul${task ? ' class="tasks"' : ''}>${lis}</ul>`);
    } else {
      const para = [];
      while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) para.push(lines[i++]);
      if (!para.length) para.push(lines[i++]);
      out.push(`<p>${inline(para.join(' '))}</p>`);
    }
  }
  return out.join('\n');
}

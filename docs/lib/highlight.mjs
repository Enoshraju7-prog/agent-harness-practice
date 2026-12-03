// Tiny build-time syntax highlighter (no dependencies). Good enough for the
// JavaScript, JSON and shell excerpts on this site; not a full parser.
const escape = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const JS_KEYWORDS = 'const|let|var|function|async|await|return|if|else|for|of|in|while|try|catch|finally|throw|new|import|export|from|break|continue|typeof|default|case|switch';
const RULES = {
  js: [
    ['c', /\/\/[^\n]*|\/\*[\s\S]*?\*\//y],
    ['s', /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/y],
    ['k', new RegExp(`\\b(?:${JS_KEYWORDS})\\b`, 'y')],
    ['b', /\b(?:true|false|null|undefined)\b/y],
    ['n', /\b\d[\d_]*(?:\.\d+)?\b/y],
    ['f', /\b[A-Za-z_$][\w$]*(?=\s*\()/y],
    ['p', /\b[A-Za-z_$][\w$]*(?=\s*:(?!:))/y],
  ],
  json: [
    ['c', /\/\/[^\n]*/y],
    ['p', /"(?:\\.|[^"\\\n])*"(?=\s*:)/y],
    ['s', /"(?:\\.|[^"\\\n])*"/y],
    ['b', /\b(?:true|false|null)\b/y],
    ['n', /-?\b\d+(?:\.\d+)?\b/y],
  ],
  sh: [
    ['c', /#[^\n]*/y],
    ['s', /'[^']*'|"(?:\\.|[^"\\])*"/y],
    ['f', /(?<=^|\n|&&\s|\|\s|;\s)\s*(?:[\w./-]+)/y],
    ['p', /\s--?[\w-]+/y],
  ],
};

export function highlight(code, lang) {
  const rules = RULES[lang];
  if (!rules) return escape(code);
  let out = '', i = 0, plain = '';
  const flush = () => { if (plain) { out += escape(plain); plain = ''; } };
  outer: while (i < code.length) {
    for (const [cls, re] of rules) {
      re.lastIndex = i;
      const m = re.exec(code);
      if (m && m[0].length) {
        flush();
        out += `<span class="t-${cls}">${escape(m[0])}</span>`;
        i += m[0].length;
        continue outer;
      }
    }
    // Skip identifiers in one go so keywords inside words don't match.
    const word = /[\w$]+/y; word.lastIndex = i;
    const w = word.exec(code);
    if (w) { plain += w[0]; i += w[0].length; } else { plain += code[i++]; }
  }
  flush();
  return out;
}

export function dedent(text) {
  const lines = text.replace(/\s+$/, '').split('\n');
  const indents = lines.filter(l => l.trim()).map(l => l.match(/^ */)[0].length);
  const min = indents.length ? Math.min(...indents) : 0;
  return lines.map(l => l.slice(min)).join('\n');
}

export { escape };

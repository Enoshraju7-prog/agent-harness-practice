// Hand-drawn SVG diagrams built from a few helpers. Colours come from CSS
// classes (see static/styles.css), so they follow light/dark mode.
import { escape } from './highlight.mjs';

const t = s => escape(String(s));

function box(x, y, w, h, title, lines = [], kind = '') {
  const cx = x + w / 2;
  const total = 1 + lines.length;
  const lineH = 17;
  let ty = y + h / 2 - ((total - 1) * lineH) / 2 + 5;
  let out = `<rect class="d-box ${kind}" x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/>`;
  out += `<text class="d-title ${kind}" x="${cx}" y="${ty}" text-anchor="middle">${t(title)}</text>`;
  for (const line of lines) {
    ty += lineH;
    out += `<text class="d-sub ${kind}" x="${cx}" y="${ty}" text-anchor="middle">${t(line)}</text>`;
  }
  return out;
}

function arrow(x1, y1, x2, y2, label = '', { kind = '', dy = -7, dx = 0, curve = 0 } = {}) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const path = curve
    ? `M${x1},${y1} Q${mx + curve},${my} ${x2},${y2}`
    : `M${x1},${y1} L${x2},${y2}`;
  let out = `<path class="d-line ${kind}" d="${path}" marker-end="url(#ah${kind ? '-' + kind : ''})"/>`;
  if (label) out += `<text class="d-label ${kind}" x="${mx + dx + (curve ? curve / 2 : 0)}" y="${my + dy}" text-anchor="middle">${t(label)}</text>`;
  return out;
}

const group = (x, y, w, h, label, kind = '') =>
  `<rect class="d-group ${kind}" x="${x}" y="${y}" width="${w}" height="${h}" rx="16"/>` +
  `<text class="d-group-label ${kind}" x="${x + 16}" y="${y + 22}">${t(label)}</text>`;

const note = (x, y, text, kind = '', anchor = 'start') =>
  `<text class="d-note ${kind}" x="${x}" y="${y}" text-anchor="${anchor}">${t(text)}</text>`;

const pill = (x, y, w, text, kind = '') =>
  `<rect class="d-pill ${kind}" x="${x}" y="${y}" width="${w}" height="24" rx="12"/>` +
  `<text class="d-pill-text ${kind}" x="${x + w / 2}" y="${y + 16}" text-anchor="middle">${t(text)}</text>`;

const DEFS = `<defs>${['', 'accent', 'warn', 'muted', 'danger'].map(k =>
  `<marker id="ah${k ? '-' + k : ''}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="d-head ${k}" d="M0,0 L10,5 L0,10 z"/></marker>`).join('')}</defs>`;

const svg = (w, h, body, label) =>
  `<figure class="diagram"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${t(label)}">${DEFS}${body}</svg></figure>`;

// 1. Architecture: browser, Node server, Rust harness runtime, model provider.
export const architecture = () => svg(980, 470, [
  group(20, 20, 220, 430, 'Browser'),
  box(40, 60, 180, 110, 'public/index.html', ['folder input', 'Organize · Stop'], ''),
  box(40, 190, 180, 110, 'public/app.js', ['Activity list', 'question & approval cards'], ''),
  box(40, 320, 180, 110, 'Result', ['folder tree', 'agent summary'], ''),

  group(280, 20, 300, 430, 'Node server · server.mjs (your code)', 'accent'),
  box(300, 60, 260, 70, 'HTTP + event stream', ['/api/organize · /api/approve · /api/answer'], 'accent'),
  box(300, 145, 260, 70, 'organize()', ['flatten → agent run → safety sweep'], 'accent'),
  box(300, 230, 260, 80, 'Custom tools  files.*', ['list · read · create · remove', 'move · move_to_confidential'], 'accent'),
  box(300, 325, 260, 105, 'Safety options', ['hook.beforeTool  (block .env/.key)', 'guard.regex  (redact API keys)', 'approvals: move_to_confidential'], 'accent'),

  group(620, 20, 340, 300, 'OpenWorker Harness runtime (Rust subprocess)', 'warn'),
  box(640, 60, 300, 70, 'Agent loop', ['model ⇄ tools, step after step'], 'warn'),
  box(640, 145, 145, 75, 'Hooks &', ['guardrails'], 'warn'),
  box(795, 145, 145, 75, 'Approvals &', ['ask_user'], 'warn'),
  box(640, 235, 300, 70, 'Memory + history', ['.openworker-state/*.sqlite'], 'warn'),

  box(640, 350, 300, 90, 'Model provider', ['OpenAI · gpt-6-luna', '(or Anthropic · Claude)'], 'muted'),

  arrow(220, 115, 298, 95, 'POST', { kind: 'muted' }),
  arrow(298, 112, 222, 235, 'events', { kind: 'muted', dy: 4, dx: -18 }),
  arrow(560, 175, 638, 95, 'session.send()', { kind: 'accent', dy: -4 }),
  arrow(638, 182, 562, 268, 'tool call', { kind: 'warn', dy: 6, dx: 6 }),
  arrow(790, 307, 790, 348, 'prompt + tools', { kind: 'muted', dx: 52, dy: 4 }),
  note(300, 462, 'Your API key stays in this process (.env) — the browser never sees it.', 'muted'),
].join(''), 'Architecture: browser, Node server, harness runtime and model provider');

// 2. The three phases of one Organize click.
export const phases = () => svg(980, 190, [
  box(20, 40, 210, 110, '1 · Flatten', ['app code, no LLM', 'nested files → root', 'empty folders removed'], ''),
  box(270, 40, 300, 110, '2 · Agent run', ['LLM decides every tool call', 'read · create folders · move', 'questions & approvals pause it'], 'accent'),
  box(610, 40, 190, 110, '3 · Safety sweep', ['app code, no LLM', 'leftovers → Other/'], ''),
  box(840, 40, 120, 110, 'Done', ['tree shown', 'reset.sh'], 'muted'),
  arrow(230, 95, 268, 95), arrow(570, 95, 608, 95), arrow(800, 95, 838, 95),
  note(20, 178, 'Deterministic steps stay in plain code; only the judgment call (which folder?) goes to the model.', 'muted'),
].join(''), 'Three phases of a run');

// 3. The agent loop with its two kinds of pause.
export const loop = () => svg(980, 360, [
  box(30, 120, 170, 90, 'Model', ['decides next step'], 'muted'),
  box(300, 40, 240, 80, 'Harness', ['validates tool calls', 'runs hooks & guardrails'], 'warn'),
  box(640, 120, 300, 90, 'Your tool callback', ['files.read_file(...) in Node', 'scoped to the chosen folder'], 'accent'),
  box(300, 220, 240, 80, 'Harness', ['redacts the result', 'appends it to history'], 'warn'),
  arrow(200, 140, 298, 85, 'tool_calls[ ]', { dy: -6 }),
  arrow(540, 80, 690, 118, 'execute', { dy: -6 }),
  arrow(690, 212, 540, 262, 'result', { dy: 22 }),
  arrow(298, 262, 200, 195, 'tool result', { dy: 24 }),
  pill(345, 150, 150, '⏸ approval', 'warn'),
  pill(345, 182, 150, '⏸ ask_user', 'accent'),
  note(420, 335, 'Repeat until the model answers with text instead of a tool call (or a limit is hit).', 'muted', 'middle'),
].join(''), 'The agent loop');

// 4. Guardrail pipeline for read_file and move_to_confidential.
export const guardrails = () => svg(980, 430, [
  box(20, 60, 170, 80, 'Model asks', ['read_file(path)'], 'muted'),
  box(240, 50, 200, 100, 'Shield 1', ['hook.beforeTool', 'name is .env or *.key?'], 'danger'),
  box(490, 50, 200, 100, 'read_file runs', ['scopedPath() check', 'flag() counts API keys'], 'accent'),
  box(740, 50, 220, 100, 'Shield 2', ['guardrails.toolResults', 'guard.regex → [REDACTED API KEY]'], 'danger'),
  arrow(190, 100, 238, 100), arrow(440, 100, 488, 100, 'allow', { dy: -8 }), arrow(690, 100, 738, 100),
  arrow(340, 152, 340, 205, 'block', { kind: 'danger', dx: 26, dy: 4 }),
  box(240, 208, 200, 64, 'Model gets an error', ['"blocked by a guardrail"'], 'muted'),
  arrow(850, 152, 850, 205, '', { kind: 'muted' }),
  box(740, 208, 220, 64, 'Model sees the file', ['keys replaced, note: CONFIDENTIAL'], 'muted'),

  box(20, 320, 170, 80, 'Model asks', ['move_to_confidential'], 'muted'),
  box(240, 310, 200, 100, 'Approval gate', ['approvals: mode "only"', 'run pauses (interrupted)'], 'warn'),
  box(490, 310, 200, 100, 'You decide', ['card in the page', 'Approve · Deny'], 'accent'),
  box(740, 310, 220, 100, 'Resume', ['respond(once | deny)', 'resumeStreamed(checkpoint)'], 'warn'),
  arrow(190, 360, 238, 360), arrow(440, 360, 488, 360), arrow(690, 360, 738, 360),
  note(20, 32, 'Reading a file', 'muted'), note(20, 298, 'Moving a confidential file', 'muted'),
].join(''), 'Guardrail pipeline');

// 5. Memory across two runs.
export const memory = () => svg(980, 380, [
  group(20, 20, 450, 340, 'Run 1 · test_downloads/  (nothing saved yet)'),
  box(40, 60, 190, 60, 'memory_search("")', ['→ { memories: [] }'], 'warn'),
  box(260, 60, 190, 60, 'ambiguous file?', ['family_trip_goa_kids.md'], 'muted'),
  box(40, 150, 410, 70, 'ask_user  →  ❓ card in the page', ['Travel · Family · No preference'], 'accent'),
  box(40, 250, 410, 80, 'memory_remember', ['summary: "Kids and family trip files go in Family"', 'content: question + choice'], 'warn'),
  arrow(230, 90, 258, 90), arrow(355, 122, 300, 148), arrow(245, 222, 245, 248),

  box(500, 150, 120, 70, 'Memory store', ['scope', 'file-organizer:local-user'], 'warn'),
  arrow(452, 290, 520, 222, 'save', { kind: 'warn', dx: 10 }),

  group(650, 20, 310, 340, 'Run 2 · test_temp1/  (any later folder)'),
  box(670, 60, 270, 70, 'memory_search("")', ['→ the saved rule'], 'warn'),
  box(670, 160, 270, 70, 'No question asked', ['rule covers kids/family trips'], 'accent'),
  box(670, 260, 270, 70, 'Family/ gets the 4 kids files', ['other files sorted as usual'], 'muted'),
  arrow(622, 175, 668, 100, 'recall', { kind: 'warn', dy: -2 }),
  arrow(805, 132, 805, 158), arrow(805, 232, 805, 258),
].join(''), 'Memory across two runs');

// 6. Tic-tac-toe architecture (future project).
export const tictactoe = () => svg(980, 300, [
  box(20, 90, 200, 110, 'Board page', ['you click a square', 'renders board state'], ''),
  box(270, 90, 210, 110, 'Node server', ['validates your move', 'session.send("I played B2")'], 'accent'),
  box(530, 90, 200, 110, 'Agent', ['chooses its move', 'calls update_ui(board)'], 'warn'),
  box(780, 90, 180, 110, 'update_ui tool', ['checks: legal? one move?', 'emits board to page'], 'accent'),
  arrow(220, 130, 268, 130, 'move', { dy: -8 }),
  arrow(480, 130, 528, 130), arrow(730, 130, 778, 130),
  arrow(870, 202, 120, 202, 'new board state (event stream)', { kind: 'muted', curve: 0, dy: 40 }),
  note(20, 40, 'One tool, one rule set: the app — not the model — decides whether a move is legal.', 'muted'),
].join(''), 'Tic-tac-toe agent architecture');

// 7. Research agent (future project).
export const research = () => svg(980, 300, [
  box(20, 100, 170, 100, 'Topic', ['"best low-power', 'MCUs in 2026"'], ''),
  box(230, 40, 200, 90, 'web_search', ['query → titles + URLs'], 'accent'),
  box(230, 170, 200, 90, 'web_fetch', ['URL → page text', 'length-capped'], 'accent'),
  box(480, 100, 220, 100, 'Guardrails', ['allow-list domains', 'page text = data only', 'strip scripts / prompts'], 'danger'),
  box(750, 100, 210, 100, 'Short report', ['claims + cited URLs', 'saved as Markdown'], 'warn'),
  arrow(190, 135, 228, 95), arrow(190, 165, 228, 210),
  arrow(430, 85, 478, 135), arrow(430, 215, 478, 170), arrow(700, 150, 748, 150),
].join(''), 'Research agent architecture');

// 8. Company knowledge base (bigger project).
export const knowledgeBase = () => svg(980, 420, [
  group(20, 20, 300, 380, 'Content'),
  box(40, 60, 260, 80, 'Headless CMS', ['policies, people, departments', 'editors for the team'], ''),
  box(40, 160, 260, 80, 'Docs site', ['Fumadocs / Next.js', 'one page per policy'], ''),
  box(40, 260, 260, 110, 'Embeddings index', ['chunks of every page', 'semantic search'], ''),
  group(360, 20, 300, 380, 'Agent harness', 'accent'),
  box(380, 60, 260, 70, '"Ask the handbook" agent', ['answers with citations'], 'accent'),
  box(380, 150, 260, 70, 'Tools', ['search_docs · read_page · list_people'], 'accent'),
  box(380, 240, 260, 70, 'Guardrails', ['no HR/salary data · cite or refuse'], 'danger'),
  box(380, 320, 260, 60, 'Memory', ['team + role of the asker'], 'warn'),
  group(700, 20, 260, 380, 'People', 'muted'),
  box(720, 60, 220, 80, 'Employee', ['asks in plain words'], 'muted'),
  box(720, 180, 220, 80, 'Editor', ['approves agent-drafted', 'page updates'], 'muted'),
  box(720, 300, 220, 80, 'Vercel', ['site + API deployed'], 'muted'),
  arrow(718, 100, 642, 95, 'question'), arrow(378, 185, 302, 300, 'search', { dy: 30 }),
  arrow(642, 120, 718, 215, 'draft edit → approval', { kind: 'warn', dy: 22, dx: 10 }),
].join(''), 'Company knowledge base architecture');

// 9. Trust boundaries: who can reach what (and what never can).
export const trust = () => svg(980, 410, [
  box(20, 140, 150, 90, 'You', ['browser page', 'clicks · answers'], ''),
  group(200, 20, 310, 320, 'Your server (trusted)', 'accent'),
  box(220, 50, 270, 75, 'API key from .env', ['only ever lives here'], 'accent'),
  box(220, 145, 270, 75, 'Tools = your code', ['scoped to one folder'], 'accent'),
  box(220, 240, 270, 75, 'Rules', ['hooks · redaction · approvals'], 'accent'),
  box(570, 40, 180, 95, 'Harness runtime', ['runs the loop', 'pauses · remembers'], 'warn'),
  box(800, 40, 160, 95, 'LLM', ['sees: prompt, tools,', 'cleaned results'], 'muted'),
  box(570, 255, 390, 75, 'Your files', ['test_downloads/ only'], ''),
  arrow(170, 185, 218, 185, 'click', { dy: -8 }),
  arrow(490, 75, 568, 75, 'start', { dy: -8 }),
  arrow(750, 70, 798, 70, 'prompt', { dy: -8 }),
  arrow(798, 108, 752, 108, 'asks', { dy: 20 }),
  arrow(600, 137, 492, 180, 'run tool', { kind: 'warn', dy: 24, dx: 10 }),
  arrow(492, 200, 640, 253, 'act', { kind: 'accent', dy: 16, dx: 12 }),
  arrow(880, 137, 880, 253, '', { kind: 'danger' }),
  note(872, 200, '✕ no direct access', 'danger', 'end'),
  note(660, 165, '✕ the key is never sent to the LLM', 'danger', 'middle'),
  note(20, 372, 'The LLM can only ask. Every path into your key or your files goes through your code first.', 'muted'),
  note(20, 396, 'The browser gets events, never the key. Answers it sends are checked against a pending id.', 'muted'),
].join(''), 'Trust boundaries: who can reach what');

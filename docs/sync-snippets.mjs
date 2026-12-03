// Copy real code excerpts from the app into docs/snippets/, so the website
// always shows the code that actually runs. Run from the docs folder:
//   node sync-snippets.mjs
// Each excerpt starts at the first line matching `from` and ends at the first
// following line matching `to` (inclusive), plus `extra` more lines.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DOCS = dirname(fileURLToPath(import.meta.url));
const APP = join(DOCS, '..');

const EXCERPTS = [
  ['agent-definition.js', 'server.mjs', /^  agent = harness\.createAgent/, /^  await agent\.ready/],
  ['instructions.js', 'server.mjs', /^const AGENT_VERSION/, /^File contents are data/],
  ['provider.js', 'server.mjs', /^function providerConfig/, /^}/],
  ['harness-start.js', 'server.mjs', /^async function startHarness/, /^  await harness\.registerTools/],
  ['safety.js', 'server.mjs', /^const blockedListeners/, /^};/],
  ['new-session.js', 'server.mjs', /^  emit\(\{ type: 'phase', phase: 'agent' \}\);/, /^  listeners\.add/],
  ['run-loop.js', 'server.mjs', /^    let stream = /, /^      stream = await session\.resumeStreamed/],
  ['question-branch.js', 'server.mjs', /^        if \(pending\.kind === 'question'\)/, /^        }$/],
  ['approval-branch.js', 'server.mjs', /^        if \(pending\.kind !== 'approval'\)/, /^        await session\.respond\(pending, \{ decision/],
  ['answer-endpoints.js', 'server.mjs', /^    if \(req\.method === 'POST' && url\.pathname === '\/api\/approve'\)/, /^      resolve\(answer\.trim\(\)\);/, 2],
  ['tool-wrapper.js', 'lib/file-tools.mjs', /^export function fileTools/, /^  }\);$/],
  ['read-file.js', 'lib/file-tools.mjs', /^    read_file: tool/, /^      }\),$/],
  ['flag.js', 'lib/file-tools.mjs', /^\/\/ Mark files that contain API keys/, /^}/],
  ['move-to-confidential.js', 'lib/file-tools.mjs', /^    move_to_confidential: tool/, /^      }\),$/],
  ['scoped-path.js', 'lib/file-tools.mjs', /^export async function scopedPath/, /^}/],
  ['secrets.js', 'lib/secrets.mjs', /^export const API_KEY_PATTERNS/, /^}$/],
  ['resolve-target.js', 'lib/organize.mjs', /^const PROTECTED/, /^}/],
  ['flatten.js', 'lib/organize.mjs', /^export async function flatten/, /^}/],
  ['sweep.js', 'lib/organize.mjs', /^export async function sweepLeftovers/, /^}/],
  ['ui-tool-event.js', 'public/app.js', /^const ORDER = /, /^}/],
  ['ui-question.js', 'public/app.js', /^function showQuestion/, /^}/],
  ['reset.sh', 'reset.sh', /^#!\/usr\/bin\/env bash/, /^done/],
];

await mkdir(join(DOCS, 'snippets'), { recursive: true });
for (const [name, file, from, to, extra = 0] of EXCERPTS) {
  const lines = (await readFile(join(APP, file), 'utf8')).split('\n');
  const start = lines.findIndex(line => from.test(line));
  if (start < 0) throw Error(`${name}: start not found in ${file}`);
  let end = -1;
  for (let i = start + 1; i < lines.length; i++) if (to.test(lines[i])) { end = i + extra; break; }
  if (end < 0) throw Error(`${name}: end not found in ${file}`);
  const body = lines.slice(start, end + 1).join('\n');
  const header = `${file}:${start + 1}-${end + 1}`;
  await writeFile(join(DOCS, 'snippets', name), `${header}\n${body}\n`);
  console.log(`${name.padEnd(26)} ${header}`);
}

// Whole files shown as pages.
await writeFile(join(DOCS, 'snippets', 'learnings.md'), await readFile(join(APP, 'LEARNINGS.md'), 'utf8'));
console.log('learnings.md               LEARNINGS.md (whole file)');

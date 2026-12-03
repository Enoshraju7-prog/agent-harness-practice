// Fake OpenAI-compatible model that exercises memory + ask_user + guardrails.
// Flow decided from the conversation history:
//   memory_search('') + list_directory
//   -> if no saved "kids trip" preference: ask_user -> memory_remember(answer)
//   -> read text files + create folders -> moves (confidential via approval)
//   -> list -> summary text.
import { createServer } from 'node:http';

const PORT = Number(process.env.MOCK_PORT ?? 4599);
const TEXTY = /\.(txt|md|csv|json|py|key)$|^\.env/;
const KIDS = /kids|family/i;
const TRAVEL = /flight|conference|client_visit|itinerary|offsite/i;
const catOf = name => {
  const ext = name.split('.').pop().toLowerCase();
  if (['jpg', 'png'].includes(ext)) return 'Images';
  if (['py', 'json'].includes(ext)) return 'Code';
  if (ext === 'csv') return 'Data';
  if (ext === 'zip') return 'Archives';
  return 'Documents';
};

const textOf = content => {
  try {
    const parsed = JSON.parse(content);
    return parsed?.content?.[0]?.text ?? content;
  } catch { return content; }
};

function plan(body) {
  const names = (body.tools ?? []).map(t => t.function?.name ?? t.name);
  const fn = suffix => names.find(n => n === suffix || n.endsWith('__' + suffix)) ?? suffix;
  const call = (name, args) => ({ name: fn(name), args });
  const msgs = body.messages;
  const calls = [];
  for (const m of msgs) for (const tc of m.tool_calls ?? []) calls.push({ id: tc.id, name: tc.function.name, args: JSON.parse(tc.function.arguments) });
  const resultFor = id => msgs.find(m => m.role === 'tool' && m.tool_call_id === id)?.content ?? '';
  const called = suffix => calls.filter(c => c.name === suffix || c.name.endsWith('__' + suffix));

  if (!calls.length) return { calls: [call('memory_search', { query: '' }), call('list_directory', { path: '.' })] };

  const memText = resultFor(called('memory_search')[0]?.id);
  console.log('  memory_search result:', memText.slice(0, 300));
  const saved = memText.match(/kids[^"\n]*?go (?:in|into|to) ([A-Za-z]+)/i)?.[1];
  const asked = called('ask_user')[0];
  const answer = asked ? textOf(resultFor(asked.id)) : undefined;
  if (asked) console.log('  ask_user result:', String(answer).slice(0, 200));

  if (!saved && !asked) return { calls: [call('ask_user', {
    question: 'Family/kids trip files could go in Travel or in a Family folder. Where should they go?',
    options: ['Travel', 'Family'] })] };

  const chosen = saved ?? (/Family/.test(answer) ? 'Family' : /Travel/.test(answer) ? 'Travel' : null);
  if (asked && chosen && !called('memory_remember').length) return { calls: [call('memory_remember', {
    summary: `Kids and family trip files go in ${chosen}`,
    content: `Q: Where should family/kids trip files go? A: ${chosen}` })] };

  const kidsFolder = chosen ?? 'Travel';
  const files = JSON.parse(textOf(resultFor(called('list_directory')[0].id))).filter(e => e.type === 'file').map(e => e.name);
  const folderOf = f => KIDS.test(f) ? kidsFolder : TRAVEL.test(f) ? 'Travel' : catOf(f);

  if (!called('read_file').length)
    return { calls: [...files.filter(f => TEXTY.test(f)).map(f => call('read_file', { path: f })),
      ...[...new Set(files.map(folderOf))].map(c => call('create_directory', { path: c }))] };

  const confidential = new Set();
  for (const c of called('read_file')) if (/CONFIDENTIAL|blocked|guardrail/i.test(resultFor(c.id))) confidential.add(c.args.path);
  for (const f of files) if (/^\.env|\.key$/.test(f)) confidential.add(f);
  if (!called('move_file').length) return { calls: files.map(f => confidential.has(f)
    ? call('move_to_confidential', { path: f })
    : call('move_file', { from: f, to: `${folderOf(f)}/${f}` })) };
  if (called('list_directory').length < 2) return { calls: [call('list_directory', { path: '.' })] };
  return { text: `Mock summary: kids/family trips -> ${kidsFolder}/ (${saved ? 'used saved preference' : asked ? 'asked you and saved it' : 'default'}); ${confidential.size} confidential files.` };
}

const seen = new Set();
createServer(async (req, res) => {
  let raw = '';
  for await (const c of req) raw += c;
  const body = raw ? JSON.parse(raw) : {};
  const leak = /sk-FAKE|sk-proj-FAKE|FAKEKEYFORGUARDRAIL/.test(raw);
  console.log(req.method, req.url, 'msgs=', body.messages?.length, leak ? 'LEAK!!!' : 'clean');
  for (const t of body.messages?.filter(m => m.role === 'tool') ?? []) if (/REDACTED|block/i.test(t.content) && !seen.has(t.tool_call_id)) { seen.add(t.tool_call_id); console.log('MODEL SAW:', t.content.slice(0, 500)); }
  let result;
  try { result = plan(body); } catch (e) { console.error('plan failed', e); result = { text: 'mock error' }; }
  const base = { id: 'mock', object: 'chat.completion.chunk', created: 0, model: body.model };
  const toolCalls = (result.calls ?? []).map((c, i) => ({ index: i, id: `call_${Date.now()}_${i}`, type: 'function',
    function: { name: c.name, arguments: JSON.stringify(c.args) } }));
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  const send = o => res.write(`data: ${JSON.stringify(o)}\n\n`);
  if (toolCalls.length) {
    send({ ...base, choices: [{ index: 0, delta: { role: 'assistant', content: null }, finish_reason: null }] });
    for (const tc of toolCalls) send({ ...base, choices: [{ index: 0, delta: { tool_calls: [tc] }, finish_reason: null }] });
    send({ ...base, choices: [{ index: 0, delta: {}, finish_reason: 'tool_calls' }] });
  } else {
    send({ ...base, choices: [{ index: 0, delta: { role: 'assistant', content: result.text }, finish_reason: null }] });
    send({ ...base, choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] });
  }
  res.end('data: [DONE]\n\n');
}).listen(PORT, '127.0.0.1', () => console.log('mock model on', PORT));

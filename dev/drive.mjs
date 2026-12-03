// Usage: node dev/drive.mjs <folder> <answer>   (app on port 3999)
// Runs Organize, answers any question with <answer>, approves Confidential moves.
const [folder = 'test_downloads/', pick = 'Family'] = process.argv.slice(2);
const post = (path, body) => fetch(`http://localhost:3999${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const res = await post('/api/organize', { directory: folder });
let buf = '', questions = 0;
for await (const chunk of res.body.pipeThrough(new TextDecoderStream())) {
  buf += chunk; let i;
  while ((i = buf.indexOf('\n\n')) !== -1) {
    const e = JSON.parse(buf.slice(6, i)); buf = buf.slice(i + 2);
    if (e.type === 'tool' && /memory_|ask_user/.test(e.name) && e.status === 'finished') console.log('MEMORY TOOL', e.name, JSON.stringify(e.args));
    if (e.type === 'tool' && e.status === 'error') console.log('TOOL ERROR', e.name, e.error);
    if (e.type === 'question') {
      questions++;
      const answer = e.options.find(o => o === pick) ?? e.options[0];
      console.log('QUESTION', e.question, JSON.stringify(e.options), '->', answer);
      await post('/api/answer', { id: e.id, answer });
    }
    if (e.type === 'approval') await post('/api/approve', { id: e.id, allow: true });
    if (['text', 'error'].includes(e.type)) console.log(e.type.toUpperCase(), e.text ?? e.message);
    if (e.type === 'done') console.log('QUESTIONS ASKED:', questions, '\nTREE', e.tree.folders.map(f => `${f.name}(${f.files.join(',')})`).join(' | '), 'loose:', e.tree.looseFiles.length);
  }
}

// Browser side: start a run, read the server's event stream, and render each
// tool call as it happens. Everything is rendered with textContent (no HTML).
const $ = id => document.getElementById(id);
const form = $('form'), input = $('directory'), organizeBtn = $('organize'), stopBtn = $('stop');
const activity = $('activity'), answer = $('answer'), tree = $('tree'), count = $('count');

const rows = new Map(); // callId -> <li>
let toolCalls = 0;
let lastQuestion = '';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

async function loadStatus() {
  const status = await fetch('/api/status').then(r => r.json());
  input.value ||= status.defaultDirectory;
  const pill = $('model');
  if (status.ready) {
    pill.textContent = `● ${status.model}`;
    pill.className = 'pill ok';
  } else {
    pill.textContent = 'Agent not ready';
    pill.className = 'pill bad';
    $('setup').hidden = false;
    $('setup').textContent = status.error;
    organizeBtn.disabled = true;
  }
}

function setPhase(name, state, note) {
  const li = document.querySelector(`[data-phase="${name}"]`);
  if (!li) return;
  li.className = state;
  if (note !== undefined) li.querySelector('small').textContent = note;
}

function section(title) {
  activity.append(el('li', 'section', title));
}

function formatArgs(args) {
  if (!args || typeof args !== 'object') return '';
  if ('from' in args && 'to' in args) return `${args.from} → ${args.to}`;
  if ('summary' in args) return args.summary;
  if ('question' in args) return args.question;
  if ('query' in args) return args.query ? `"${args.query}"` : '(all saved preferences)';
  return Object.values(args).map(String).join(', ');
}

function appStep(step) {
  const icons = { move: '↥', rmdir: '✕', mkdir: '+', skip: '!' };
  const labels = { move: 'move', rmdir: 'remove folder', mkdir: 'create folder', skip: 'skipped' };
  const li = el('li', 'app');
  li.append(el('span', 'icon', icons[step.action] ?? '·'));
  const body = el('div');
  body.append(el('span', 'tool', labels[step.action] ?? step.action), document.createTextNode('  '), el('span', 'args', step.detail));
  li.append(body, el('span', 'meta', 'app'));
  activity.append(li);
}

const ORDER = { queued: 0, start: 1, finished: 1.5, ok: 2, error: 2, blocked: 2 };
const MEMORY_TOOLS = /^memory_|^ask_user$/;
function toolEvent(event) {
  let li = rows.get(event.callId);
  if (!li) {
    li = el('li', 'running');
    li.dataset.status = 'queued';
    li.append(el('span', 'icon', '…'), el('div'), el('span', 'meta', ''));
    rows.set(event.callId, li);
    activity.append(li);
    toolCalls++;
    count.textContent = `· ${toolCalls} tool call${toolCalls === 1 ? '' : 's'}`;
  }
  // Events can arrive out of order: never move a finished call back to "running".
  if (ORDER[event.status] < ORDER[li.dataset.status]) return;
  li.dataset.status = event.status;
  const [icon, body, meta] = li.children;
  if (event.args !== undefined) li.dataset.args = formatArgs(event.args);
  if (event.name === 'ask_user' && !li.dataset.args && lastQuestion) li.dataset.args = lastQuestion;
  body.replaceChildren(el('span', 'tool', event.name), document.createTextNode('  '), el('span', 'args', li.dataset.args ?? ''));
  if (MEMORY_TOOLS.test(event.name)) li.classList.add('memory');
  if (event.status === 'finished') {
    li.className = MEMORY_TOOLS.test(event.name) ? 'done memory' : 'done'; icon.textContent = MEMORY_TOOLS.test(event.name) ? '🧠' : '✓'; meta.textContent = 'done';
    if (event.name === 'memory_remember') noteMemory(li.dataset.args);
  } else if (event.status === 'ok') {
    li.className = 'done'; icon.textContent = '✓'; meta.textContent = `${event.ms} ms`;
    if (event.result?.confidential)
      body.append(el('div', 'shield', `🛡 Confidential: ${event.result.apiKeysFound} API key(s) redacted before the LLM saw this file`));
  } else if (event.status === 'blocked') {
    li.className = 'blocked'; icon.textContent = '🛡'; meta.textContent = 'blocked';
    body.append(el('div', 'shield', event.error));
  } else if (event.status === 'error') {
    li.className = 'error'; icon.textContent = '✗'; meta.textContent = 'failed';
    body.append(el('div', 'err', event.error));
  } else {
    li.className = 'running'; icon.textContent = '⟳'; meta.textContent = 'running';
  }
  li.scrollIntoView({ block: 'nearest' });
}

function renderTree(result) {
  const lines = [];
  for (const folder of result.folders) {
    lines.push(`${folder.name}/  (${folder.files.length})`);
    folder.files.forEach((file, i) => lines.push(`${i === folder.files.length - 1 ? '└─' : '├─'} ${file}`));
  }
  for (const file of result.looseFiles) lines.push(`${file}   ← still at root`);
  tree.className = 'tree';
  tree.textContent = lines.join('\n') || '(empty folder)';
}

function handle(event) {
  switch (event.type) {
    case 'start':
      section(`Organizing ${event.folder}`);
      break;
    case 'phase':
      setPhase(event.phase, 'running', '');
      section({ flatten: '1 · Flatten (app)', agent: '2 · Agent tool calls', sweep: '3 · Safety sweep (app)' }[event.phase]);
      break;
    case 'phase-done':
      setPhase(event.phase, event.status && event.status !== 'completed' ? 'failed' : 'done', event.summary);
      break;
    case 'step':
      appStep(event);
      break;
    case 'tool':
      toolEvent(event);
      break;
    case 'thinking':
      setPhase('agent', 'running', 'Agent is thinking…');
      break;
    case 'wait':
      setPhase('agent', 'running', `Waiting for the model… ${Math.round(event.elapsedMs / 1000)}s`);
      break;
    case 'text':
      answer.className = 'answer';
      answer.textContent = event.text;
      break;
    case 'notice':
      section(event.message);
      break;
    case 'done':
      renderTree(event.tree);
      // Calls that never ran (e.g. a denied approval) should not keep spinning.
      for (const li of rows.values()) if (['queued', 'start'].includes(li.dataset.status)) {
        li.className = 'blocked'; li.children[0].textContent = '–'; li.children[2].textContent = 'not run';
      }
      break;
    case 'approval':
      showApproval(event);
      break;
    case 'question': {
      // Label the ask_user row with the question (the row may not exist yet).
      lastQuestion = event.question;
      const row = [...rows.values()].reverse().find(li => li.querySelector('.tool')?.textContent === 'ask_user');
      if (row && !row.dataset.args) {
        row.dataset.args = event.question;
        row.querySelector('.args').textContent = event.question;
      }
      showQuestion(event);
      break;
    }
    case 'question-done': {
      const card = document.querySelector(`[data-question="${CSS.escape(event.id)}"]`);
      if (card) {
        card.classList.add('resolved');
        card.querySelector('.buttons').replaceChildren(el('strong', '', `✓ You chose: ${event.answer}`));
      }
      break;
    }
    case 'approval-done': {
      const card = document.querySelector(`[data-approval="${CSS.escape(event.id)}"]`);
      if (card) {
        card.classList.add('resolved');
        card.querySelector('.buttons').replaceChildren(el('strong', '', event.allowed ? '✓ Approved' : '✗ Denied'));
      }
      break;
    }
    case 'error': {
      const box = el('div', 'error-box', event.message);
      answer.className = 'answer';
      answer.replaceChildren(box);
      break;
    }
  }
}

function showQuestion(event) {
  const card = el('div', 'approval question');
  card.dataset.question = event.id;
  card.append(el('h3', '', '❓ The agent needs your preference'), el('div', '', event.question));
  const buttons = el('div', 'buttons choices');
  for (const option of event.options) {
    const button = el('button', option.startsWith('No preference') ? 'deny' : '', option);
    button.type = 'button';
    button.onclick = () => {
      buttons.querySelectorAll('button').forEach(b => { b.disabled = true; });
      fetch('/api/answer', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: event.id, answer: option }) });
    };
    buttons.append(button);
  }
  card.append(buttons, el('div', 'hint muted', 'Your answer is saved to the agent\'s memory and reused for other folders.'));
  $('approvals').append(card);
  setPhase('agent', 'running', 'Waiting for your answer…');
  card.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

function noteMemory(summary) {
  if (!summary) return;
  section(`🧠 Saved to memory: ${summary}`);
}

function showApproval(event) {
  const card = el('div', 'approval');
  card.dataset.approval = event.id;
  card.append(el('h3', '', '🛡 Approval needed'));
  const text = el('div');
  text.append(document.createTextNode('The agent wants to move '), el('code', '', String(event.arguments?.path ?? '?')),
    document.createTextNode(' into '), el('code', '', 'Confidential/'), document.createTextNode(` (tool: ${event.tool}).`));
  const buttons = el('div', 'buttons');
  const decide = allow => {
    buttons.querySelectorAll('button').forEach(b => { b.disabled = true; });
    fetch('/api/approve', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: event.id, allow }) });
  };
  const yes = el('button', '', 'Approve'), no = el('button', 'deny', 'Deny');
  yes.type = no.type = 'button';
  yes.onclick = () => decide(true); no.onclick = () => decide(false);
  buttons.append(yes, no);
  card.append(text, buttons);
  $('approvals').append(card);
  setPhase('agent', 'running', 'Waiting for your approval…');
  card.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  rows.clear(); toolCalls = 0; lastQuestion = ''; count.textContent = '';
  activity.replaceChildren();
  $('approvals').replaceChildren();
  answer.className = 'answer muted'; answer.textContent = 'Working…';
  tree.className = 'tree muted'; tree.textContent = 'The final folder layout appears here.';
  for (const p of ['flatten', 'agent', 'sweep']) setPhase(p, '', '');
  organizeBtn.disabled = true; stopBtn.hidden = false;
  try {
    const res = await fetch('/api/organize', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ directory: input.value }) });
    if (!res.ok) {
      handle({ type: 'error', message: (await res.json().catch(() => ({}))).error ?? `HTTP ${res.status}` });
      return;
    }
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      let split;
      while ((split = buffer.indexOf('\n\n')) !== -1) {
        const chunk = buffer.slice(0, split);
        buffer = buffer.slice(split + 2);
        if (chunk.startsWith('data: ')) handle(JSON.parse(chunk.slice(6)));
      }
    }
  } catch (error) {
    handle({ type: 'error', message: error.message });
  } finally {
    organizeBtn.disabled = false; stopBtn.hidden = true;
  }
});

stopBtn.addEventListener('click', () => fetch('/api/stop', { method: 'POST' }));

loadStatus().catch(error => handle({ type: 'error', message: error.message }));

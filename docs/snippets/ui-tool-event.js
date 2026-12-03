public/app.js:65-103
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

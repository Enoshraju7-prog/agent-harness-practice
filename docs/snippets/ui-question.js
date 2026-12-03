public/app.js:193-212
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

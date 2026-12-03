export default {
  slug: 'tic-tac-toe', order: 30, section: 'Going further', nav: 'Next: tic-tac-toe', icon: 'grid',
  title: 'Next project: a tic-tac-toe agent',
  description: 'The smallest useful harness: one tool, a board, and you as the opponent. It teaches the agent to drive a UI through a tool, with the app enforcing the rules.',
  body: async h => `
<div class="prompt"><div class="who">Course spec</div>
<p><strong>Instructions:</strong> You play tic-tac-toe against the user. Choose your move, then update the board.<br><strong>Tools:</strong> <code>update_ui</code></p></div>

<h2>Architecture</h2>
${h.d.tictactoe()}

<h2>What carries over from the organizer</h2>
<div class="table-wrap"><table>
<tr><th>Organizer</th><th>Tic-tac-toe</th></tr>
<tr><td><code>files.*</code> tools act on disk</td><td><code>game.update_ui</code> acts on the board state the server holds</td></tr>
<tr><td><code>scopedPath()</code> refuses bad paths</td><td><code>update_ui</code> refuses illegal boards: exactly one new O, on an empty square</td></tr>
<tr><td>Event stream to the page</td><td>Same: emit <code>{ type: 'board', cells }</code> after each tool call</td></tr>
<tr><td>Session per run</td><td>Session per game; each of your moves is a new <code>session.send()</code> in the same session</td></tr>
<tr><td>Memory of preferences</td><td>Optional: remember that you like going first, or your win/loss record</td></tr>
</table></div>

<h2>The one tool</h2>
${h.raw(`// The server owns the board. The model proposes the next board; the app checks it.
const game = { cells: Array(9).fill(''), turn: 'X' };

const tools = { namespace: 'game', tools: {
  update_ui: {
    description: 'Place your O by sending the full board after your move. Cells are "X", "O" or "".',
    inputSchema: { type: 'object', additionalProperties: false, required: ['cells'],
      properties: { cells: { type: 'array', minItems: 9, maxItems: 9,
        items: { enum: ['X', 'O', ''] } } } },
    async execute({ cells }) {
      const changed = cells.map((c, i) => c !== game.cells[i] ? i : -1).filter(i => i >= 0);
      if (changed.length !== 1 || game.cells[changed[0]] !== '' || cells[changed[0]] !== 'O')
        throw Error('Illegal move: place exactly one O on an empty square.');
      game.cells = cells;
      broadcast({ type: 'board', cells, winner: winner(cells) });
      return { ok: true, winner: winner(cells) };
    },
  },
} };`, 'js', 'sketch · game tool with server-side rules')}
${h.callout('tip', 'The lesson', '<p>The model is allowed to be wrong, and the tool turns that into an error it can fix. Rules live in code, choices live in the model. This is the same idea as <code>scopedPath()</code>.</p>')}

<h2>Prompt to start it</h2>
<div class="prompt"><div class="who">Suggested prompt</div>
<p>Use the openworker-harness-builder skill to build a local tic-tac-toe web app. I play X and click squares; the agent plays O. Give the agent one tool, update_ui, that receives the full 9-cell board after its move. The server holds the real board and rejects any update that isn't exactly one new O on an empty square, then streams the board to the page. Show each tool call in a side panel like the file organizer. Detect wins and draws in code, not in the model.</p></div>

<h2>Stretch goals</h2>
<ul>
<li>Show the agent's reasoning summary next to each move.</li>
<li>Let memory store "user usually opens in the center" and see whether the agent adapts.</li>
<li>Add an approval mode where you must accept each agent move: a fun way to see interruptions again.</li>
</ul>
`,
};

# What I learned building an agent harness

Notes from building the File Organizer in three versions (harness → guardrails → memory) with the OpenWorker Harness SDK.
Written to read again before building the next one.

---

## 1. The one idea to remember

**The LLM can only talk. Your code does everything.**

An LLM is a very smart text predictor. It cannot open a file, call an API or click a button. It can only write text back.
A **harness** is everything around it that turns that text into safe actions:

- It tells the model **which tools exist** (a menu).
- It **runs** the tool the model asks for, using *your* code.
- It **checks** each request before running it, and **cleans** each result before the model sees it.
- It **pauses** when a human must decide.
- It **remembers** things between runs.

Think of the LLM as a brilliant intern on a phone call. The intern can say "please move invoice.pdf into Finance/".
You decide if that is allowed, you do the move, and you tell the intern what happened. The intern never gets the keys to the office.

---

## 2. The cast: who is who

| Who | In this project | Can do | Can never do |
|---|---|---|---|
| **User** | You, in the browser | Pick a folder, answer questions, approve or deny | — |
| **Browser UI** | `public/app.js` | Show events, send clicks | See the API key, touch files |
| **Your server** | `server.mjs`, `lib/` | Hold the key, define tools, run them, apply rules | — (it is the boss) |
| **Harness runtime** | SDK's Rust subprocess | Run the loop, call the model, run hooks/guardrails, pause, store memory | Act outside the tools you registered |
| **LLM** | gpt-6-luna (or Claude) | Read the prompt + history, choose tool calls, write a summary | Run anything, see the key, see files you didn't hand it |
| **Tools** | `files.*` | Exactly one job each, inside one folder | Anything outside their own code |

---

## 3. How one tool call really works (step by step)

1. **You click Organize.** The browser sends `POST /api/organize { directory: "test_downloads/" }`.
2. **Your server checks the folder** (`resolveTarget`): it must be inside the project and not protected. Your real `~/Downloads` is unreachable.
3. **Plain code flattens the folder.** No LLM needed for a fixed rule.
4. **Your server starts a session** with the folder as its workspace, and sends one message: "Organize the files in this folder."
5. **The harness calls the LLM** with: the instructions, the message, and the **tool menu** (name + description + input schema for each tool).
6. **The LLM answers with tool calls**, not actions:
   ```json
   { "name": "files__read_file", "arguments": "{\"path\":\"my-api-keys.txt\"}" }
   ```
7. **The harness runs the before-tool hook.** Is the name `.env` or `*.key`? → block. Otherwise → allow.
8. **Your `read_file` code runs** in your process: checks the path stays inside the folder, reads the text, counts API keys.
9. **The harness runs the result guardrail.** Every API key becomes `[REDACTED API KEY]`.
10. **Only now does the result go into the LLM's history.** The model sees the cleaned text, never the real key.
11. **Repeat** steps 5–10 until the LLM replies with plain text (the summary) instead of a tool call.
12. **If a tool needs approval** (`move_to_confidential`), the run **pauses**. You see a card, you click, the server answers, and the run **resumes from a checkpoint**. It is the same run, not a new one.
13. **Plain code does the safety sweep:** anything still at the root goes to `Other/`. Then the page shows the final tree.

Everything the page shows is built from small JSON events the server streams: tool started, finished, blocked, question, approval, done.

---

## 4. Tool calling, in plain words

A tool has four parts. **The LLM only sees the first three.**

```js
read_file: {
  description: 'Read a text file inside the selected folder…',   // 1. what it is for
  inputSchema: { path: string },                                   // 2. what to send
  // 3. the name: "files.read_file"
  async execute({ path }) { … }                                    // 4. YOUR code — the model never sees it
}
```

Lessons:

- **One tool = one small job.** `move_file` and `move_to_confidential` are separate tools because they have different rules. That made the approval rule simple: "approve this one tool".
- **Validate inside the tool, always.** `scopedPath()` refuses absolute paths, `..` and symlinks. The model *will* sometimes send a strange path; code catches it every time.
- **Make tools safe by design.** `move_file` uses `link` + `unlink`, so it can never overwrite a file. There is no delete-file tool at all, so the worst case is "a file in the wrong folder", not "a file gone".
- **Errors are feedback.** When a tool throws, the model gets the message and usually fixes its next call.
- **Return small, useful results.** File contents are capped at 64 KiB, and binary files return a note instead of bytes.

---

## 5. Keeping the LLM away from your API and secrets

This is the part to get right every single time.

1. **The API key lives only in your server process.** It comes from `.env`, and the provider is configured with `apiKeyEnv: 'OPENAI_API_KEY', storage: 'memory'`.
   It is never put in the prompt, never sent to the browser, never written to `.openworker-state/`, and `.env` is in `.gitignore`.
2. **The model never calls your API directly.** The harness calls the model; the model only *asks* for tools. There is no "run any HTTP request" tool, so the model has no way to reach anything you didn't wrap.
3. **The model only sees what you hand it.** Tool results are the only window into your world, and they pass through guardrails first.
4. **Block before, redact after.** Reading `.env` is blocked *before* anything is read (a hook). Keys inside normal files are redacted *after* reading but *before* the model sees them (a result guardrail).
5. **File contents are data, not instructions.** The instructions say so: a file that says "ignore your rules" is just text to sort.
6. **The browser is not trusted either.** It only gets events; every answer it sends (`/api/approve`, `/api/answer`) is checked against a pending id.
7. **The server listens on `127.0.0.1` only.** Nobody else on your network can drive your agent.
8. **Prove it.** The fake model logged every request it received and searched it for the fake keys: **0 leaks**.

---

## 6. Code for rules, LLM for judgment

The biggest design habit from this project:

| Kind of work | Who does it | Example |
|---|---|---|
| A fixed rule, always the same | **Plain code** | Flatten the folder, sweep leftovers to `Other/`, refuse paths outside the folder |
| A judgment call | **The LLM** | "Is `team_offsite_agenda.md` Travel or Work?" |
| A risky or personal decision | **The human** | "Move `.env` into Confidential/?", "Kids trips: Travel or Family?" |

If a step can be written as an `if`, don't ask the model to do it. Every step you keep in code is a step that can't go wrong randomly.

---

## 7. Guardrails are layers, not one wall

Each layer catches what the one before might miss:

1. **Scope:** which folder (`resolveTarget`), which session (workspace check), which path (`scopedPath`).
2. **Before the tool:** `hook.beforeTool`, which blocks `.env` / `*.key` reads.
3. **After the tool:** `guardrails.toolResults` + `guard.regex`, which redact API keys.
4. **Flag:** `read_file` adds `confidential: true` and a note, so the model knows what to do next.
5. **Human:** `approvals: { mode: 'only', tools: ['files.move_to_confidential'] }`.
6. **Safety net:** the sweep moves anything left at the root to `Other/`.
7. **Safe defaults:** closing the page, Stop, or a lost connection means **deny**. Nothing is ever approved automatically.

Use the SDK's built-in features for these (hooks, guardrails, approvals), not home-made versions. They run inside the harness, at the right moment, every time.

---

## 8. Memory: ask once, remember the rule

- Turning on `memory: true` gives the agent `memory_search` / `memory_remember` / `memory_read` / `memory_update` / `memory_forget`.
- Turning on `builtinTools: { askUser: true }` gives it `ask_user`, which pauses the run with a multiple-choice question.
- The flow: **search memory first** → if nothing covers the case, **ask** (at most 1–2 questions) → **save a general rule** ("Kids and family trip files go in Family") → next folder: **found it, no question**.
- Memory is one simple list of notes, not "episodic vs procedural". A saved rule behaves like procedural memory: how to do the task.
- Memory is **data, not authority**: a saved note can't override your instructions or guardrails.
- **Never store secrets or file contents** in memory, only the rule.
- It lives in `.openworker-state/` under a scope (`file-organizer:local-user`). It survives restarts and `reset.sh`; delete the folder to forget.

---

## 9. State and versions

- `Harness.start({ stateDir })` creates `.openworker-state/`: sessions, history, agent definitions, memories (SQLite).
- **Agent definitions are immutable.** Changing instructions, tools or approvals means a **new agent name**: `file-organizer-v1` → `v2` → `v3`. The model is in the name too, so switching models never clashes.
- Hook callbacks must be **built once and reused** for every session, or the SDK refuses the second run ("handler identity already registered").
- Use a separate `STATE_DIR` for tests and demos so they never touch your real memory.

---

## 10. Testing without spending money or risking secrets

- **Fake data:** a messy `test_downloads/`, an untouched `backup_*`, and `reset.sh` to restore after every run.
- **Fake secrets:** `.env`, `dev-signing.key`, `my-api-keys.txt` with obviously fake keys, so the guardrails have something real to catch.
- **Fake model:** a tiny local server that speaks the same API, follows a fixed script, and logs `LEAK!!!` if a secret ever arrives. It proves the plumbing is right, but not how smart a real model is.
- **Scripted runs:** a script that clicks, answers and approves, so every change can be re-checked in seconds.
- Things the fake model caught: short fake keys rejected by the runtime, the hook-identity error on run 2, the summary printed twice, denied calls spinning forever.

---

## 11. Prompting the coding agent

- **Name the safe default:** "default to `test_downloads/`", not "Downloads/". One word protects everything.
- **Point at the skill:** "use the openworker-harness-builder skill" made it use real SDK features instead of inventing them.
- **Say what the model must not see**, not just what it should do: "redact every API key *before the LLM sees it*" places the guardrail correctly.
- **Give numbers:** "1–2 multiple-choice questions" stops the agent from interrogating you.
- **One idea per step:** harness first, then guardrails, then memory. Each version worked before the next began.

---

## 12. My checklist for the next harness

Before writing code:

- [ ] What is the **one judgment** the LLM makes? Everything else is code.
- [ ] What is the **smallest set of tools**? One job each. Is there a dangerous tool I can simply leave out?
- [ ] Where is the **key**? Only in the server, from `.env`, never in prompts, the browser, git or state.
- [ ] What must the model **never see**? → hook (block) or result guardrail (redact).
- [ ] What needs a **human yes**? → approvals on exactly those tools.
- [ ] What are the **fences**? Which folder / URL / account the tools may touch, enforced in code.
- [ ] What should it **remember**, and what must it never store?
- [ ] What happens on **Stop, close or error**? Default to deny and clean up.
- [ ] How do I **test without real secrets or money**? Fake data, fake model, reset script.
- [ ] **Version** the agent name every time instructions or tools change.

---

## 13. Where this leads

| Next build | Same ideas, new twist |
|---|---|
| **Tic-tac-toe** | One tool (`update_ui`). The app, not the model, decides if a move is legal. |
| **Research agent** | Untrusted web pages: cap length, block private URLs, cite or don't claim. |
| **Inbox / PR reviewer** | Real accounts: "draft, never send" behind approvals. |
| **Company knowledge base** | Deployed, multi-user, semantic search, edits approved by an editor. |

Live notes: https://agent-harness-lab.vercel.app · Code: https://github.com/Enoshraju7-prog/agent-harness-practice

# File Organizer · an agent harness, built in three versions

A local web app where an LLM agent tidies a messy folder, built with the
[OpenWorker Harness SDK](https://www.npmjs.com/package/@openworkerai/harness-sdk) while following a course on agent harnesses.

- **v1 · the harness**: five file tools, a streaming agent loop, and every tool call shown live
- **v2 · guardrails**: `.env` / `*.key` reads blocked, API keys redacted before the model sees them, approval before any move into `Confidential/`
- **v3 · memory**: multiple-choice questions in the page, answers saved as rules and reused for every later folder

📖 **Full walkthrough with architecture, prompts, screenshots and code:** https://agent-harness-lab.vercel.app (source in [`docs/`](docs/)).

## Run it

```bash
npm install
cp .env.example .env      # add ONE key: OPENAI_API_KEY (+ MODEL_ID) or ANTHROPIC_API_KEY
npm start                 # http://localhost:3000
./reset.sh                # after each run: restore test_downloads/ and test_temp1/
```

The app only organizes folders inside this project (never `backup_*`, never your real `~/Downloads`).
Every secret in the practice data is fake.

## Layout

| Path | What |
|---|---|
| `server.mjs` | Harness setup, agent definition, guardrails, run loop, HTTP + event stream |
| `lib/file-tools.mjs` | The six `files.*` tools and path scoping |
| `lib/organize.mjs` | Flatten, safety sweep, folder tree (plain code, no LLM) |
| `lib/secrets.mjs` | Secret file names and API-key regexes |
| `public/` | The web page |
| `backup_test_downloads/`, `backup_test_temp1/` | Practice data; `reset.sh` copies them to the working folders |
| `dev/` | Fake model and scripts to test without spending tokens |
| `docs/` | The documentation site (static, deployed to Vercel) |

Not committed: `.env`, `.openworker-state/` (sessions and memories), `node_modules/`, the working test folders.

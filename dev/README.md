# dev/ — testing without spending tokens

| File | What it does |
|---|---|
| `mock-model.mjs` | A fake OpenAI-compatible model on port 4599. It follows a fixed script (memory_search → ask_user → memory_remember → read → create → move → list) and logs `LEAK!!!` if a fake secret ever appears in a request. |
| `drive.mjs` | Runs one Organize from the command line, answers the question and approves every confidential move. |
| `capture-screenshots.mjs` | Drives headless Chrome over the DevTools protocol (no packages) and saves the screenshots used in `docs/static/images/`. |

```bash
node dev/mock-model.mjs &
MOCK_MODEL_URL=http://127.0.0.1:4599/v1 STATE_DIR=/tmp/organizer-test PORT=3999 node server.mjs &
node dev/drive.mjs test_downloads/ Family        # run 1: asks, saves the answer
node dev/drive.mjs test_temp1/                   # run 2: no question, uses memory
node dev/capture-screenshots.mjs docs/static/images   # after ./reset.sh and a fresh STATE_DIR
./reset.sh
```

The fake model proves the plumbing (events, guardrails, approvals, memory). It says nothing about how well a real model organizes.

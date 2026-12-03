terminal
mkdir ~/agent-harness-practice && cd ~/agent-harness-practice

# install the OpenWorker skill for Claude Code, in this folder only
npx @openworkerai/openworker-harness-builder --agent claude --project .

# then, in Claude Code, paste the build prompt (default folder: test_downloads/)

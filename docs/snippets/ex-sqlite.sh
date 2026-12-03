look inside (read-only)
# every saved memory, as JSON
sqlite3 -readonly .openworker-state/runtime.sqlite3 \
  "SELECT data FROM assistant_memories;"

# forget everything (stop the app first)
rm -rf .openworker-state

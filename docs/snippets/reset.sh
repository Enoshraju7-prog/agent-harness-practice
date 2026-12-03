reset.sh:1-17
#!/usr/bin/env bash
# Restore every practice folder to its original messy state from its backup:
#   test_downloads/ <- backup_test_downloads/
#   test_temp1/     <- backup_test_temp1/
# Saved memories (preferences) are NOT touched; see README note in the chat.
set -euo pipefail
cd "$(dirname "$0")"

for name in test_downloads test_temp1; do
  if [ ! -d "backup_$name" ]; then
    echo "Error: backup_$name/ not found. Skipping $name/." >&2
    continue
  fi
  rm -rf "$name"
  cp -R "backup_$name" "$name"
  echo "Reset done: $name/ restored ($(find "$name" -type f | wc -l | tr -d ' ') files)."
done

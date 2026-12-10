#!/usr/bin/env bash
# Fail when a pull request changes a plugin without raising `version` in its plugin.json.
# Claude Code compares versions, so an unchanged version means installed copies never update.
#   scripts/check-version-bump.sh <base-ref>
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
base=$(git merge-base "$1" HEAD)
status=0
for plugin in $(git -c core.quotePath=false diff --name-only "$base" HEAD -- 'plugins/*/**' | awk -F/ 'NF>=3 {print $2}' | sort -u); do
  manifest="plugins/$plugin/.claude-plugin/plugin.json"
  [[ -f "$manifest" ]] || continue                                  # plugin removed
  git cat-file -e "$base:$manifest" 2>/dev/null || continue         # new plugin
  old=$(git show "$base:$manifest" | jq -r '.version // empty')
  new=$(jq -r '.version // empty' "$manifest")
  if [[ -z "$new" || "$old" == "$new" ]]; then
    echo "✘ plugins/$plugin changed but its version is still ${new:-unset} (was ${old:-unset}). Raise it in $manifest."
    status=1
  else
    echo "✔ $plugin: $old → $new"
  fi
done
exit $status

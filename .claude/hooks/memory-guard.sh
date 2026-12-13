#!/usr/bin/env bash
# PreToolUse (Bash): blocks a `git commit` that includes code but no memory changelog line.
# Enforces the CLAUDE.md rule "update memory in the same commit".
MEM='^(project-memory|memory|docs/memory)/'
cmd=$(jq -r '.tool_input.command // ""')
echo "$cmd" | grep -qE '(^|[^[:alnum:]_-])git[^|;&]*[[:space:]]commit([[:space:]]|$)' || exit 0
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
files=$(git diff --cached --name-only)
# `git commit -a` / `-am` also commits tracked changes that aren't staged yet.
if echo "$cmd" | grep -qE 'commit[^|;&]*[[:space:]](-[[:alnum:]]*a[[:alnum:]]*|--all)([[:space:]]|$)'; then
  files=$(printf '%s\n%s' "$files" "$(git diff --name-only)")
fi
files=$(echo "$files" | sed '/^$/d')
[ -z "$files" ] && exit 0
echo "$files" | grep -qvE "$MEM" || exit 0                   # only memory files: fine
echo "$files" | grep -qE "${MEM}changelog\.md$" && exit 0     # changelog included: fine
echo "This commit changes code but not the memory changelog. Per CLAUDE.md, add a changelog line (and errors/decisions if they changed) in the same commit, then commit again." >&2
exit 2

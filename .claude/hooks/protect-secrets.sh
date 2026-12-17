#!/usr/bin/env bash
# PreToolUse (Edit|Write|Bash): blocks edits to .env files and blanket `git add -A` / `git add .`.
input=$(cat)
tool=$(echo "$input" | jq -r '.tool_name // ""')
if [ "$tool" = "Bash" ]; then
  cmd=$(echo "$input" | jq -r '.tool_input.command // ""')
  if echo "$cmd" | grep -qE '(^|[^[:alnum:]_-])git[^|;&]*[[:space:]]add[^|;&]*[[:space:]](-A|--all|\.)([[:space:]]|$)'; then
    echo "Blanket staging is blocked in this repo (it once staged .env). Stage the specific files you changed: git add <path> ..." >&2
    exit 2
  fi
  exit 0
fi
path=$(echo "$input" | jq -r '.tool_input.file_path // ""')
case "$(basename "$path")" in
  .env.example) exit 0 ;;
  .env|.env.*) echo "Editing $path is blocked: it holds secrets. Ask the owner to change it, or edit .env.example instead." >&2; exit 2 ;;
esac
exit 0

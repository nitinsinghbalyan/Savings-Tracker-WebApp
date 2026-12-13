#!/usr/bin/env bash
# PostToolUse (Edit|Write): after a JS/JSX edit, reports only the lint errors that have
# caused blank screens here before (see project-memory/error-history.md):
#   no-use-before-define       state/derived value used above its declaration (TDZ crash)
#   no-undef                   e.g. useState dropped from the imports in a refactor
#   react-hooks/rules-of-hooks hook called conditionally or after an early return
# Other existing lint errors are left to `npm run lint`, so this never nags about old code.
path=$(jq -r '.tool_input.file_path // ""')
case "$path" in *.js|*.jsx|*.mjs) ;; *) exit 0 ;; esac
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
[ -x node_modules/.bin/eslint ] && [ -f "$path" ] || exit 0
hits=$(node_modules/.bin/eslint --format json "$path" 2>/dev/null | jq -r '
  .[] | .filePath as $f | .messages[]
  | select(.severity == 2)
  | select(.ruleId == "no-use-before-define" or .ruleId == "no-undef" or .ruleId == "react-hooks/rules-of-hooks")
  | "\($f):\(.line):\(.column)  \(.message)  (\(.ruleId))"')
[ -z "$hits" ] && exit 0
echo "Blank-screen risk in $path (these crash at render but pass vite build):" >&2
echo "$hits" >&2
exit 2

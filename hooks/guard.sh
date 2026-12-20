#!/bin/bash
# guard.sh — PreToolUse hook that blocks tool calls a project says must never
# happen without a human: edits to protected paths, deploy commands, deploy
# tools, and credentials written into files.
#
# Rules live in .claude/guard.conf (one per line, fields split by " :: "):
#
#   protect     :: <glob>   :: <reason and how to get approval>
#   deny-bash   :: <regex>  :: <reason and how to get approval>
#   deny-tool   :: <regex>  :: <reason and how to get approval>
#   deny-content:: <regex>  :: <reason and how to get approval>
#
#   protect       Edit/Write/MultiEdit/NotebookEdit on a path matching <glob>,
#                 relative to the project root. `*` also matches `/`.
#   deny-bash     a Bash command matching <regex> (bash ERE).
#   deny-tool     a tool name matching <regex>, e.g. MCP deploy tools.
#   deny-content  text written by Write/Edit/MultiEdit matching <regex>. The
#                 matched text is never printed.
#
# The config file, this script, and the Claude Code settings files that
# register it (.claude/settings.json, .claude/settings.local.json) are always
# protected, so an agent cannot lift a rule or unregister the hook by editing
# them through Edit/Write.
#
# A rule the hook cannot read (unknown kind, missing " :: ", or a pattern that
# is not a valid regex) blocks every call until a human fixes it: a broken rule
# must never quietly allow what it was written to stop.
#
# A block exits 2 with the reason on stderr; Claude Code shows it to the agent.
# With no config file the hook does nothing. Dependencies: jq.

set -euo pipefail

ROOT="${CLAUDE_PROJECT_DIR:-$PWD}"
CONF="${GUARD_CONF:-$ROOT/.claude/guard.conf}"

[ -f "$CONF" ] || exit 0

block() {
  printf 'Blocked by guard.sh (%s): %s\n' "$1" "$2" >&2
  exit 2
}

if ! command -v jq >/dev/null 2>&1; then
  block "setup" "jq is missing, so the rules in $CONF cannot be checked. Install jq, or ask the user to remove the guard hook."
fi

if [ -t 0 ]; then INPUT="{}"; else INPUT=$(cat); fi

TOOL=$(printf '%s' "$INPUT" | jq -r '.tool_name // empty' 2>/dev/null) ||
  block "setup" "could not parse the hook input as JSON."

FILE=$(printf '%s' "$INPUT" | jq -r '.tool_input.file_path // .tool_input.notebook_path // empty')
CMD=$(printf '%s' "$INPUT" | jq -r '.tool_input.command // empty')
TEXT=$(printf '%s' "$INPUT" | jq -r '[.tool_input.content, .tool_input.new_string, .tool_input.new_source, (.tool_input.edits // [] | .[].new_string)] | map(select(. != null)) | join("\n")')

REL=""
if [ -n "$FILE" ]; then
  case "$FILE" in
    "$ROOT"/*) REL="${FILE#"$ROOT"/}" ;;
    /*) REL="$FILE" ;;
    *) REL="${FILE#./}" ;;
  esac
fi

is_edit=0
case "$TOOL" in Edit|Write|MultiEdit|NotebookEdit) is_edit=1 ;; esac

if [ "$is_edit" = 1 ] && [ -n "$REL" ]; then
  conf_rel="${CONF#"$ROOT"/}"
  self="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/$(basename "${BASH_SOURCE[0]}")"
  case "$REL" in
    /*) abs="$REL" ;;
    *) abs="$ROOT/$REL" ;;
  esac
  case "$REL" in
    "$conf_rel"|hooks/guard.sh|.claude/hooks/guard.sh|\
    .claude/settings.json|.claude/settings.local.json|\
    */.claude/settings.json|*/.claude/settings.local.json)
      block "$REL" "the guard, its rules and the settings that register it change only by a human. Ask the user to edit $REL." ;;
  esac
  if [ "$abs" = "$self" ]; then
    block "$REL" "the guard, its rules and the settings that register it change only by a human. Ask the user to edit $REL."
  fi
fi

bad_rule() {
  block "guard.conf" "line $1 of $CONF $2, so it cannot be checked. Ask the user to fix that line; until then every call is blocked."
}

trim() { local s="$1"; s="${s#"${s%%[![:space:]]*}"}"; printf '%s' "${s%"${s##*[![:space:]]}"}"; }

lineno=0
while IFS= read -r line || [ -n "$line" ]; do
  lineno=$((lineno + 1))
  case "$(trim "$line")" in ''|'#'*) continue ;; esac
  [[ "$line" == *::* ]] || bad_rule "$lineno" "has no ' :: ' between its fields"
  kind=$(trim "${line%%::*}")
  rest="${line#*::}"
  pattern=$(trim "${rest%%::*}")
  [ -n "$pattern" ] || bad_rule "$lineno" "has an empty pattern"
  if [[ "$rest" == *::* ]]; then
    reason=$(trim "${rest#*::}")
  else
    reason="no reason given in $CONF"
  fi

  case "$kind" in
    deny-bash|deny-tool)
      rc=0; [[ "" =~ $pattern ]] || rc=$?
      [ "$rc" -le 1 ] || bad_rule "$lineno" "has a pattern that is not a valid regex" ;;
    deny-content)
      rc=0; grep -Eq -- "$pattern" </dev/null 2>/dev/null || rc=$?
      [ "$rc" -le 1 ] || bad_rule "$lineno" "has a pattern that is not a valid regex" ;;
    protect) ;;
    *) bad_rule "$lineno" "has an unknown kind '$kind' (use protect, deny-bash, deny-tool or deny-content)" ;;
  esac

  case "$kind" in
    protect)
      # shellcheck disable=SC2053  # the pattern is a glob on purpose
      if [ "$is_edit" = 1 ] && [ -n "$REL" ] && [[ "$REL" == $pattern ]]; then
        block "$REL" "$reason"
      fi ;;
    deny-bash)
      if [ "$TOOL" = "Bash" ] && [[ "$CMD" =~ $pattern ]]; then
        block "Bash" "$reason"
      fi ;;
    deny-tool)
      if [[ "$TOOL" =~ $pattern ]]; then
        block "$TOOL" "$reason"
      fi ;;
    deny-content)
      if [ "$is_edit" = 1 ] && [ -n "$TEXT" ] && grep -Eq -- "$pattern" <<<"$TEXT"; then
        block "${REL:-$TOOL}" "$reason"
      fi ;;
  esac
done < "$CONF"

exit 0

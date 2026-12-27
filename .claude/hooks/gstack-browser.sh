#!/bin/bash
# Claude cloud sessions only: point gstack at the preinstalled Chromium and link /browse.
C=/opt/pw-browsers/chromium
G="$HOME/.claude/skills/gstack"
[ "$CLAUDE_CODE_REMOTE" = "true" ] && [ -x "$C" ] && [ -x "$G/setup" ] || exit 0
export GSTACK_CHROMIUM_PATH="$C"
[ -n "$CLAUDE_ENV_FILE" ] && echo "export GSTACK_CHROMIUM_PATH=$C" >> "$CLAUDE_ENV_FILE"
[ -e "$HOME/.claude/skills/browse" ] || (cd "$G" && DO_NOT_TRACK=1 GSTACK_UPDATE_CHANNEL=stable ./setup --yes --add-include browse </dev/null >/dev/null 2>&1)
exit 0

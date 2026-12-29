# Two Accounts for Claude Code: design (updated 2026-12-29)

**Goal:** the real Claude Code panel for two accounts at the same time in one window.

**Non-goals:** moving chats between accounts, switching automatically at usage limits, reading or copying login tokens, editing the official extension's files.

## How it works
- The official extension supports one account folder per window. `lib/panel-build.js` makes a second copy of it on the user's computer, changed by `lib/panel-copy.js`. `lib/auto-setup.js` runs that after install and after each official update.
- Editor-facing names (commands, views, settings, diff schemes, log) become `claude2...`. New names must not contain the old ones, because the official code matches parts of names.
- The bare client name `claude-vscode` and the `mcp__claude-vscode__` tool names are not changed: they say truthfully which client this is.
- Both copies share one host process, so `process.env` cannot be changed. `lib/account-lock.js` gives the copy a private `process.env` with `CLAUDE_CONFIG_DIR` set to `~/.claude-account-2` and login overrides removed. Programs started without an explicit env get it too.
- If an expected name is missing after an official update, the build stops.
- `~/.claude-account-2/ide` links to `~/.claude/ide` (editor connection files, not logins).
- Shortcuts, file types and self-update are removed from the copy.

## Tests
`npm test` covers renaming, the account lock, colors and the .vsix writer. Before installing a rebuilt copy, check in a window with a throwaway home folder: both panels open together, a diff from each can be accepted or rejected, both return after a restart, and each log mentions only its own account folder.

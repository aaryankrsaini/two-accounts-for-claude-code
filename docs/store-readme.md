# Two Accounts for Claude Code

Use two Claude Code accounts at the same time in one VS Code or Antigravity window.

**Unofficial.** Not made, endorsed or supported by Anthropic. "Claude" and "Claude Code" belong to Anthropic.

## What it does
Two buttons appear in the status bar:

- **Claude 1** opens the official Claude Code panel with your usual login.
- **Claude 2** opens Claude Code in an editor tab, signed in to your second account.

The first time you open Claude 2, sign in with your second account. Both stay signed in, so there is no switching.

## You need
- The official Claude Code extension
- Two Claude accounts that you are allowed to use. Anthropic's terms apply to each one.

## Commands (Ctrl+Shift+P)
- **Two Accounts: Open Account 1**
- **Two Accounts: Open Account 2**
- **Two Accounts: New Account 2 Chat**
- **Two Accounts: Open Account 2 in Terminal**
- **Two Accounts: Resume Account 2 Chat in Terminal**

## Privacy
This extension collects nothing and makes no network requests of its own. It does not read or copy login tokens. Claude Code keeps account 2's login, chats and settings in `.claude-account-2` in your user folder. Account 2 shares only the editor connection folder (`.claude/ide`) with account 1.

## Good to know
- Settings, skills and plugins from account 1 are not copied to account 2.
- Closing or reloading the window stops running tasks.
- Avoid having both accounts edit the same file at once.
- Uninstalling does not delete `.claude-account-2`. Delete that folder yourself to remove account 2's data.

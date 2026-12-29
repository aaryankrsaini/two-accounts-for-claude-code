# Two Accounts for Claude Code

Use two Claude Code accounts at the same time in one Antigravity or VS Code window.

**Unofficial.** Not made, endorsed or supported by Anthropic. "Claude" and "Claude Code" belong to Anthropic.

## Set up

### 1. Drag the file in

Download [claude-2-easy-setup.vsix](https://github.com/aaryankrsaini/two-accounts-for-claude-code/releases/latest/download/claude-2-easy-setup.vsix). Open Extensions (`Ctrl+Shift+X`, or `Cmd+Shift+X` on a Mac) and drag the file into the list.

![The setup file being dropped on the Extensions list](docs/images/1-drag.png)

Dragging doesn't work? Press `Ctrl+Shift+P`, run **Extensions: Install from VSIX...** and pick the file.

### 2. Wait about a minute

The rest happens by itself. It gets the official Claude Code extension if you don't have it, then builds the Claude 2 panel on your computer. If the editor asks whether you trust a publisher, check the name and choose for yourself.

![Messages saying that Claude 2 is being set up](docs/images/2-setting-up.png)

### 3. Sign in

Claude 2 opens when it is ready. Sign in with your **second** account. Your first account stays signed in to the official panel.

![The Claude 2 panel asking how you want to sign in](docs/images/3-ready.png)

## Switch between accounts

Use the buttons at the bottom of the window:

- **Claude 1** opens your first account, in the official panel.
- **Claude 2** opens your second account.

Both can work at the same time. Avoid having them edit the same file at once.

## Change Claude 2's color

A different color makes it easy to see which account you are using.

1. Open the **Claude 2** side bar: point at the Claude icons on the left to see their names.
2. Under **Color**, pick one of the 10 colors.
3. Click **Reload Window**. This stops any Claude task that is still running, so let those finish first.

![The Color section with pink picked and the Reload Window button](docs/images/4-pick-color.png)

Claude 2 comes back in the new color, and it stays that way.

![The Claude 2 panel in pink](docs/images/5-new-color.png)

## Updates

When the official Claude Code extension updates, Claude 2 is updated too. Click **Reload Window** when it asks.

## Good to know

- Anthropic's terms apply to each of your accounts.
- The Claude 2 panel is a changed copy of the official extension, made on your computer. Share the setup file, not that copy.
- Account 2 keeps its login, chats and settings in `.claude-account-2` in your user folder.
- This extension collects nothing and does not read or copy login tokens.

## Remove it

Uninstall **Claude 2 Code** and **Two Accounts for Claude Code**. To delete account 2's login and chats too, delete the `.claude-account-2` folder.

## For developers

- `npm test` runs the tests.
- `npm run package-share` builds `claude-2-easy-setup.vsix`.
- [docs/design.md](https://github.com/aaryankrsaini/two-accounts-for-claude-code/blob/main/docs/design.md) explains how it works.

Never commit or share `claude-code-account-2.vsix`: it contains Anthropic's code. This repository contains none of it. The code here is under the [MIT license](https://github.com/aaryankrsaini/two-accounts-for-claude-code/blob/main/LICENSE).

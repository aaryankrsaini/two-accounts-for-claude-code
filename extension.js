const os = require('os');
const fs = require('fs');
const path = require('path');
const vscode = require('vscode');
const { accountTwoEnv, findClaude, prepareAccountTwo } = require('./lib/accounts');

const OFFICIAL = 'anthropic.claude-code';
const PANEL_TWO = 'local.claude-code-account-2';
const ICON = 'comment-discussion';
const TAB_NAME = 'Claude 2 (terminal)';
// Only the shared version has this file. The store version uses the terminal for account 2.
const autoSetup = fs.existsSync(path.join(__dirname, 'lib', 'auto-setup.js')) ? require('./lib/auto-setup') : undefined;
// The README with pictures. Only the shared version has it.
const GUIDE = path.join(__dirname, 'guide', 'README.md');
let accountTwoTabs = []; // open account 2 tabs, newest last

function currentFolder() {
  const file = vscode.window.activeTextEditor?.document.uri;
  const folder = (file && vscode.workspace.getWorkspaceFolder(file)) || vscode.workspace.workspaceFolders?.[0];
  return folder ? folder.uri.fsPath : os.homedir();
}

// Keep account 2 tabs together; the first one opens beside the code.
function accountTwoColumn() {
  const isAccountTwo = (t) => t.label === TAB_NAME && t.input instanceof vscode.TabInputTerminal;
  const group = vscode.window.tabGroups.all.find((g) => g.tabs.some(isAccountTwo));
  return group ? group.viewColumn : vscode.ViewColumn.Beside;
}

async function openAccountOne() {
  if (!vscode.extensions.getExtension(OFFICIAL)) {
    vscode.window.showErrorMessage('Account 1 uses the official Claude Code extension. Install or enable it, then try again.');
    return;
  }
  await vscode.commands.executeCommand('claude-vscode.editor.openLast');
}

function startAccountTwo(args = []) {
  const home = os.homedir();
  try {
    const dir = prepareAccountTwo(home);
    const claude = findClaude(vscode.extensions.getExtension(OFFICIAL)?.extensionPath, home, process.platform);
    const env = accountTwoEnv(dir, process.env);
    if (claude.bundled) env.DISABLE_AUTOUPDATER = '1'; // the official extension updates this copy
    const tab = vscode.window.createTerminal({
      name: TAB_NAME,
      shellPath: claude.file,
      shellArgs: args,
      cwd: currentFolder(),
      env,
      iconPath: new vscode.ThemeIcon(ICON),
      color: new vscode.ThemeColor('terminal.ansiBlue'),
      location: { viewColumn: accountTwoColumn() },
      isTransient: true, // never let the editor restore this tab without its account settings
    });
    accountTwoTabs.push(tab);
    tab.show();
  } catch (err) {
    vscode.window.showErrorMessage(`Could not start Claude account 2: ${err.message}`);
  }
}

async function openAccountTwo(command = 'claude2-vscode.editor.openLast') {
  if (vscode.extensions.getExtension(PANEL_TWO)) {
    await vscode.commands.executeCommand(command);
  } else if (autoSetup?.isRunning()) {
    vscode.window.showInformationMessage('Claude 2 is still being set up. It opens by itself when it is ready.');
  } else if (command === 'claude2-vscode.editor.open') {
    startAccountTwo();
  } else {
    openAccountTwoTerminal();
  }
}

function openAccountTwoTerminal() {
  const tab = accountTwoTabs.at(-1);
  if (tab) tab.show();
  else startAccountTwo();
}

function activate(context) {
  const command = (id, run) => vscode.commands.registerCommand(id, run);
  const button = (text, id, tooltip, priority) => {
    const item = vscode.window.createStatusBarItem(id, vscode.StatusBarAlignment.Left, priority);
    Object.assign(item, { name: text, text: `$(${ICON}) ${text}`, command: id, tooltip });
    item.show();
    return item;
  };
  context.subscriptions.push(
    command('claudeTwoAccounts.openOne', openAccountOne),
    command('claudeTwoAccounts.openTwo', () => openAccountTwo()),
    command('claudeTwoAccounts.newTwo', () => openAccountTwo('claude2-vscode.editor.open')),
    command('claudeTwoAccounts.openTwoTerminal', openAccountTwoTerminal),
    command('claudeTwoAccounts.resumeTwoTerminal', () => startAccountTwo(['--resume'])),
    button('Claude 1', 'claudeTwoAccounts.openOne', 'Open Claude account 1 (official panel)', 2),
    button('Claude 2', 'claudeTwoAccounts.openTwo', 'Open Claude account 2', 1),
    vscode.window.onDidCloseTerminal((t) => { accountTwoTabs = accountTwoTabs.filter((tab) => tab !== t); }),
  );
  if (fs.existsSync(GUIDE)) {
    context.subscriptions.push(command('claudeTwoAccounts.openGuide', () => vscode.commands.executeCommand('markdown.showPreview', vscode.Uri.file(GUIDE))));
  }
  autoSetup?.setUp(context);
}

module.exports = { activate };

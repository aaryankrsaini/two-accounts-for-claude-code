// Sets up the Claude 2 panel by itself, and builds it again when the official extension updates.
const fs = require('fs');
const os = require('os');
const path = require('path');
const vscode = require('vscode');
const { buildPanel } = require('./panel-build');

const OFFICIAL = 'anthropic.claude-code';
const PANEL_TWO = 'local.claude-code-account-2';
const STALE = 10 * 60_000;
let running = false;

const versionOf = (id) => vscode.extensions.getExtension(id)?.packageJSON.version;
const reload = () => vscode.commands.executeCommand('workbench.action.reloadWindow');

function appears(id, ms) {
  if (vscode.extensions.getExtension(id)) return Promise.resolve(true);
  return new Promise((resolve) => {
    const finish = (found) => { clearTimeout(timer); watch.dispose(); resolve(found); };
    const watch = vscode.extensions.onDidChange(() => { if (vscode.extensions.getExtension(id)) finish(true); });
    const timer = setTimeout(finish, ms, false);
  });
}

// Several windows can start at once: only one sets up.
function takeLock(context) {
  const lock = path.join(context.globalStorageUri.fsPath, 'setup.lock');
  fs.mkdirSync(path.dirname(lock), { recursive: true });
  try {
    if (Date.now() - fs.statSync(lock).mtimeMs > STALE) fs.rmdirSync(lock);
  } catch { /* no lock */ }
  try {
    fs.mkdirSync(lock);
  } catch {
    return undefined;
  }
  return () => fs.rmSync(lock, { recursive: true, force: true });
}

async function install(context, progress) {
  if (!vscode.extensions.getExtension(OFFICIAL)) {
    progress.report({ message: 'Getting the official Claude Code extension...' });
    await vscode.commands.executeCommand('workbench.extensions.installExtension', OFFICIAL);
    if (!await appears(OFFICIAL, 60_000)) throw new Error('The official Claude Code extension is not installed or is turned off.');
  }
  progress.report({ message: 'Building the Claude 2 panel...' });
  const work = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'claude-account-2-'));
  try {
    const file = path.join(work, 'claude-code-account-2.vsix');
    await buildPanel(vscode.extensions.getExtension(OFFICIAL).extensionPath, context.extensionPath, file);
    progress.report({ message: 'Installing the Claude 2 panel...' });
    await vscode.commands.executeCommand('workbench.extensions.installExtension', vscode.Uri.file(file));
  } finally {
    await fs.promises.rm(work, { recursive: true, force: true });
  }
}

async function setUp(context, { again = false } = {}) {
  const had = versionOf(PANEL_TWO);
  const official = versionOf(OFFICIAL);
  if (had && had === official) return;
  if (had && !official) return;
  // Once for each official version: a panel that was removed or turned off on purpose stays so.
  const tried = context.globalState.get('setUpFor');
  if (!again && tried && (!had || tried === official)) return;
  const release = running ? undefined : takeLock(context);
  if (!release) return;
  running = true;
  try {
    await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: had ? 'Updating Claude 2' : 'Setting up Claude 2' },
      (progress) => install(context, progress),
    );
    await context.globalState.update('setUpFor', versionOf(OFFICIAL));
    if (had) {
      // Not by itself: a reload would stop work that is running.
      vscode.window.showInformationMessage('Claude 2 was updated. Reload the window to use the new version.', 'Reload Window').then((pick) => { if (pick) reload(); });
    } else if (await appears(PANEL_TWO, 15_000)) {
      await vscode.commands.executeCommand('claude2-vscode.editor.openLast');
      vscode.window.showInformationMessage('Claude 2 is ready. Sign in with your second account.', 'Open Guide').then((pick) => { if (pick) vscode.commands.executeCommand('claudeTwoAccounts.openGuide'); });
    } else {
      await reload();
    }
  } catch (err) {
    await context.globalState.update('setUpFor', official ?? 'failed');
    vscode.window.showErrorMessage(`Could not set up the Claude 2 panel: ${err.message}`, 'Try Again').then((pick) => { if (pick) setUp(context, { again: true }); });
  } finally {
    running = false;
    release();
  }
}

module.exports = { setUp, isRunning: () => running };

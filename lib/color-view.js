// The Color section under account 2's session list.
const crypto = require('crypto');
const vscode = require('vscode');
const { COLORS, applyColor, currentColor, saveColor } = require('./colors');

const VIEW = 'claude2AccountColor';

function page(current) {
  const nonce = crypto.randomBytes(16).toString('hex');
  const title = (name) => name[0].toUpperCase() + name.slice(1);
  const swatches = Object.entries(COLORS).map(([name, { main }]) =>
    `<button class="swatch" data-name="${name}" title="${title(name)}" aria-label="${title(name)}" aria-pressed="${name === current}"><i style="background:${main}"></i></button>`).join('');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'">
<style>
body{padding:8px 14px;color:var(--vscode-foreground);font:var(--vscode-font-size) var(--vscode-font-family)}
#swatches{display:grid;grid-template-columns:repeat(5,28px);gap:6px 10px}
.swatch{width:28px;height:28px;padding:3px;border:2px solid transparent;border-radius:50%;background:none;cursor:pointer}
.swatch i{display:block;width:100%;height:100%;border-radius:50%}
.swatch[aria-pressed=true]{border-color:var(--vscode-foreground)}
.swatch:focus-visible{outline:1px solid var(--vscode-focusBorder);outline-offset:2px}
#apply{display:flex;align-items:center;gap:10px;margin-top:8px}
#reload{flex:none;padding:5px 12px;border:0;border-radius:4px;color:#fff;font:inherit;cursor:pointer}
#reload:disabled{opacity:.6;cursor:default}
#note{margin:0;font-size:.9em;color:var(--vscode-descriptionForeground)}
[hidden]{display:none!important}
</style></head><body>
<div id="swatches" role="group" aria-label="Claude 2 color">${swatches}</div>
<div id="apply" hidden><button id="reload">Reload Window</button><p id="note" role="status">Stops running tasks.</p></div>
<script nonce="${nonce}">
const vscode = acquireVsCodeApi();
const current = ${JSON.stringify(current)};
const buttonColors = ${JSON.stringify(Object.fromEntries(Object.entries(COLORS).map(([name, c]) => [name, c.button])))};
const swatches = [...document.querySelectorAll('.swatch')];
const reload = document.getElementById('reload');
const note = document.getElementById('note');
let picked = current;
function pick(name) {
  picked = name;
  for (const s of swatches) s.setAttribute('aria-pressed', s.dataset.name === name);
  document.getElementById('apply').hidden = name === current;
  reload.style.background = buttonColors[name];
}
for (const s of swatches) s.addEventListener('click', () => pick(s.dataset.name));
reload.addEventListener('click', () => { reload.disabled = true; vscode.postMessage({ color: picked }); });
window.addEventListener('message', (e) => { reload.disabled = false; note.textContent = e.data.error; });
</script></body></html>`;
}

function registerColorView(context, dir, accountDir) {
  context.subscriptions.push(vscode.window.registerWebviewViewProvider(VIEW, {
    resolveWebviewView({ webview }) {
      webview.options = { enableScripts: true, localResourceRoots: [] };
      webview.html = page(currentColor(dir));
      webview.onDidReceiveMessage(async ({ color }) => {
        try {
          applyColor(dir, color);
          saveColor(accountDir, color);
          await vscode.commands.executeCommand('workbench.action.reloadWindow');
        } catch (err) {
          webview.postMessage({ error: `Could not change the color: ${err.message}` });
        }
      });
    },
  }, { webviewOptions: { retainContextWhenHidden: true } }));
}

module.exports = { VIEW, page, registerColorView };

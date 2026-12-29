// Builds claude-code-account-2.vsix from the newest official extension on this PC.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { buildPanel } = require('../lib/panel-build');

const root = path.join(__dirname, '..');

function newestOfficial(home) {
  const found = [];
  for (const editor of ['.antigravity-ide', '.antigravity', '.vscode']) {
    const dir = path.join(home, editor, 'extensions');
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (!name.startsWith('anthropic.claude-code-')) continue;
      const full = path.join(dir, name);
      try {
        found.push({ full, version: JSON.parse(fs.readFileSync(path.join(full, 'package.json'), 'utf8')).version });
      } catch { /* a half-removed old version */ }
    }
  }
  found.sort((a, b) => b.version.localeCompare(a.version, 'en', { numeric: true }));
  if (!found.length) throw new Error('The official Claude Code extension was not found.');
  return found[0].full;
}

const out = path.join(root, 'claude-code-account-2.vsix');
buildPanel(newestOfficial(os.homedir()), root, out).then((version) => console.log(`Built ${out} (${version})`));

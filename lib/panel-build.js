// Makes the Claude 2 panel's .vsix from an installed copy of the official extension.
const fs = require('fs');
const path = require('path');
const { recolor, recolorStyle, renameCode, transformCode, transformManifest } = require('./panel-copy');
const { ANY_COLOR, COLORS, tint } = require('./colors');
const { writeZip } = require('./vsix');

const README = '# Claude 2 Code\n\nLocal, unofficial copy of the Claude Code panel for a second account. Built on this PC by Two Accounts for Claude Code. Do not share or publish.\n';
const LOGOS = ['claude-logo.svg', 'claude-logo-pending.svg', 'claude-logo-done.svg'];

function editFor(name) {
  if (name === 'package.json') return (s) => JSON.stringify(transformManifest(JSON.parse(s)), null, 2);
  if (name === 'extension.js') return (s) => recolor(transformCode(s));
  if (/^webview\/[^/]+\.js$/.test(name)) return (s) => recolor(renameCode(s));
  if (/^webview\/(index|newLook)\.css$/.test(name)) return recolorStyle;
  if (/^resources\/[^/]+\.svg$/.test(name)) return recolor;
  return undefined;
}

function manifestXml({ name, publisher, version, displayName, description, engines }) {
  const x = (s) => String(s).replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`);
  return `<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011"><Metadata><Identity Language="en-US" Id="${x(name)}" Version="${x(version)}" Publisher="${x(publisher)}"/><DisplayName>${x(displayName)}</DisplayName><Description xml:space="preserve">${x(description)}</Description><Properties><Property Id="Microsoft.VisualStudio.Code.Engine" Value="${x(engines.vscode)}"/></Properties></Metadata><Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation><Dependencies/><Assets><Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/></Assets></PackageManifest>`;
}
const CONTENT_TYPES = '<?xml version="1.0" encoding="utf-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension=".json" ContentType="application/json"/><Default Extension=".vsixmanifest" ContentType="text/xml"/></Types>';

// root: this extension's folder, which holds lib and media.
function panelFiles(official, root) {
  const files = new Map();
  const text = (name) => files.get(name).data.toString();
  const add = (name, data) => files.set(name, { data: Buffer.from(data) });
  for (const entry of fs.readdirSync(official, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath ?? entry.path, entry.name);
    const name = path.relative(official, file).split(path.sep).join('/');
    if (/\.compiled(\.\d+)?$|\.vsixmanifest$|^readme\.md$/i.test(name)) continue;
    const change = editFor(name);
    if (!change) {
      files.set(name, { file, mode: name.startsWith('resources/native-binary/') ? 0o755 : fs.statSync(file).mode & 0o777 });
      continue;
    }
    const before = fs.readFileSync(file, 'utf8');
    // Switching colors would also change the official extension's own use of one of ours.
    if (before.search(ANY_COLOR) !== -1) throw new Error(`${name} already uses one of account 2's colors. The copy was not built.`);
    add(name, change(before));
  }
  for (const color of Object.keys(COLORS)) for (const logo of LOGOS) add(`resources/tint-${color}/${logo}`, tint(text(`resources/${logo}`), color));
  files.set('resources/two-accounts.png', { file: path.join(root, 'media', 'icon.png') });
  for (const name of ['account-lock.js', 'accounts.js', 'colors.js', 'color-view.js', 'panel-main.js']) files.set(`account-2/${name}`, { file: path.join(root, 'lib', name) });
  add('README.md', README);
  return files;
}

// files: paths inside the extension.
async function writeVsix(out, files) {
  const manifest = JSON.parse(files.get('package.json').data);
  const all = new Map([
    ['extension.vsixmanifest', { data: Buffer.from(manifestXml(manifest)) }],
    ['[Content_Types].xml', { data: Buffer.from(CONTENT_TYPES) }],
  ]);
  for (const [name, source] of files) all.set(`extension/${name}`, source);
  await writeZip(out, all);
  return manifest.version;
}

const buildPanel = (official, root, out) => writeVsix(out, panelFiles(official, root));

module.exports = { buildPanel, panelFiles, writeVsix };

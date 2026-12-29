// Account 2's colors, and switching the installed panel from one to another.
// The panel has its color written into its files, so a switch rewrites those files.
const fs = require('fs');
const path = require('path');

// main: logo and accents. button: dark enough for white text. mid: hover. hue: colored text.
const COLORS = {
  blue: { main: '#4C8DFF', button: '#2F6FE0', mid: '#3D78DB', hue: 262 },
  cyan: { main: '#1FC8F0', button: '#0B7A99', mid: '#0E86A8', hue: 219 },
  teal: { main: '#1ED6B5', button: '#0A7F6C', mid: '#0D8A76', hue: 175 },
  green: { main: '#3DDC68', button: '#1B8239', mid: '#208E40', hue: 149 },
  lime: { main: '#A6E22E', button: '#587B08', mid: '#63890C', hue: 126 },
  yellow: { main: '#FFD02E', button: '#8A6900', mid: '#987400', hue: 90 },
  orange: { main: '#FF8A1F', button: '#BA5600', mid: '#C75E04', hue: 55 },
  red: { main: '#FF4D5E', button: '#CF2237', mid: '#DB3347', hue: 19 },
  pink: { main: '#FF5CB8', button: '#C92782', mid: '#D43690', hue: 350 },
  purple: { main: '#A970FF', button: '#7C3FE0', mid: '#8A50E8', hue: 299 },
};
const DEFAULT = 'blue';
const FILES = [
  'extension.js', 'package.json', 'webview/index.js', 'webview/index.css', 'webview/newLook.css',
  'resources/clawd.svg', 'resources/welcome-art-dark.svg', 'resources/welcome-art-light.svg',
];

const ROLE = {};
for (const color of Object.values(COLORS)) for (const role of ['main', 'button', 'mid']) ROLE[color[role]] = role;
const ANY_COLOR = new RegExp(Object.keys(ROLE).join('|'), 'g');

// Works from any color to any other, so an interrupted switch is repaired by the next one.
function tint(text, name) {
  const color = COLORS[name];
  return text
    .replace(ANY_COLOR, (hex) => color[ROLE[hex]])
    .replace(/(--app-brand-text:oklch\(from var\(--tone\)\s*l c )[\d.]+\)/g, `$1${color.hue})`)
    .replace(/\btint-[a-z]+\b(?=["/])/g, `tint-${name}`);
}

function currentColor(dir) {
  const found = /resources\/tint-([a-z]+)\//.exec(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))?.[1];
  return Object.hasOwn(COLORS, found ?? '') ? found : DEFAULT;
}

function applyColor(dir, name) {
  if (!Object.hasOwn(COLORS, name)) throw new Error(`Unknown color: ${name}`);
  const changes = [];
  for (const file of FILES) {
    const full = path.join(dir, file);
    if (!fs.existsSync(full)) continue;
    const before = fs.readFileSync(full, 'utf8');
    const after = tint(before, name);
    if (after !== before) changes.push([full, after]);
  }
  // package.json says which color is on, so it goes last.
  changes.sort(([a], [b]) => a.endsWith('package.json') - b.endsWith('package.json'));
  for (const [full, text] of changes) {
    const unfinished = `${full}.${process.pid}.new`;
    try {
      fs.writeFileSync(unfinished, text);
      fs.renameSync(unfinished, full);
    } finally {
      fs.rmSync(unfinished, { force: true });
    }
  }
  // The editor keeps a copy of package.json until this list looks newer.
  const list = path.join(dir, '..', 'extensions.json');
  if (changes.length && fs.existsSync(list)) fs.utimesSync(list, new Date(), new Date());
  return changes.length;
}

const savedFile = (accountDir) => path.join(accountDir, 'panel-color.txt');

function savedColor(accountDir) {
  try {
    const name = fs.readFileSync(savedFile(accountDir), 'utf8').trim();
    return Object.hasOwn(COLORS, name) ? name : undefined;
  } catch {
    return undefined;
  }
}

const saveColor = (accountDir, name) => fs.writeFileSync(savedFile(accountDir), `${name}\n`);

module.exports = { COLORS, DEFAULT, ANY_COLOR, tint, currentColor, applyColor, savedColor, saveColor };

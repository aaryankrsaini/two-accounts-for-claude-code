const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { COLORS, applyColor, currentColor, savedColor, saveColor, tint } = require('../lib/colors');

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const BLUE = 'a{color:#4C8DFF1a;background:#2F6FE0;border:#3D78DB;--app-brand-text:oklch(from var(--tone)l c 262)}"tint-blue","resources/tint-blue/x"#f97316';

test('ten distinct colors, with buttons dark enough for white text', () => {
  assert.strictEqual(Object.keys(COLORS).length, 10);
  assert.strictEqual(new Set(Object.values(COLORS).flatMap((c) => [c.main, c.button, c.mid])).size, 30);
  for (const [name, c] of Object.entries(COLORS)) {
    const [r, g, b] = rgb(c.button);
    const contrast = 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
    assert.ok(contrast >= 4.5, `${name} ${contrast.toFixed(2)}`);
  }
});

test('hue matches the main color', () => {
  for (const [name, c] of Object.entries(COLORS)) {
    const [r, g, b] = rgb(c.main);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const hue = (Math.atan2(0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s) * 180 / Math.PI + 360) % 360;
    const off = Math.abs(((hue - c.hue + 540) % 360) - 180);
    assert.ok(off <= 6, `${name}: ${hue.toFixed(0)}, not ${c.hue}`);
  }
});

test('every color can follow every other and return to blue', () => {
  let text = BLUE;
  for (const name of Object.keys(COLORS)) {
    text = tint(text, name);
    assert.strictEqual(text, tint(BLUE, name));
    assert.ok(text.includes(COLORS[name].main) && text.includes(`"tint-${name}"`) && text.includes('#f97316'));
  }
  assert.strictEqual(tint(text, 'blue'), BLUE);
});

test('a switch changes the files, is remembered, and refuses unknown names', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'colors-'));
  try {
    fs.writeFileSync(path.join(dir, 'package.json'), '{"icon":"resources/tint-blue/claude-logo.svg"}');
    fs.writeFileSync(path.join(dir, 'extension.js'), BLUE);
    assert.strictEqual(currentColor(dir), 'blue');
    assert.strictEqual(applyColor(dir, 'pink'), 2);
    assert.strictEqual(currentColor(dir), 'pink');
    assert.strictEqual(applyColor(dir, 'pink'), 0);
    assert.throws(() => applyColor(dir, '../x'), /Unknown color/);
    assert.strictEqual(savedColor(dir), undefined);
    saveColor(dir, 'pink');
    assert.strictEqual(savedColor(dir), 'pink');
    assert.deepStrictEqual(fs.readdirSync(dir).sort(), ['extension.js', 'package.json', 'panel-color.txt']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

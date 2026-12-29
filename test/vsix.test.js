const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { slowCrc, writeZip } = require('../lib/vsix');

test('the fallback checksum matches the built-in one, also in pieces', { skip: !zlib.crc32 }, () => {
  const data = Buffer.from('Two accounts, one window. '.repeat(50));
  assert.strictEqual(slowCrc(data, 0), zlib.crc32(data));
  assert.strictEqual(slowCrc(data.subarray(7), slowCrc(data.subarray(0, 7), 0)), zlib.crc32(data));
});

test('a zip lists every file with its size, place and mode', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vsix-'));
  try {
    fs.writeFileSync(path.join(dir, 'tool'), 'run me');
    const out = path.join(dir, 'a.vsix');
    await writeZip(out, new Map([['a/é.txt', { data: Buffer.from('hello') }], ['tool', { file: path.join(dir, 'tool'), mode: 0o755 }]]));
    const zip = fs.readFileSync(out);
    const end = zip.length - 22;
    assert.strictEqual(zip.readUInt16LE(end + 10), 2);
    let at = zip.readUInt32LE(end + 16);
    const seen = [];
    for (let i = 0; i < 2; i++) {
      const size = zip.readUInt32LE(at + 24);
      const length = zip.readUInt16LE(at + 28);
      const local = zip.readUInt32LE(at + 42);
      const start = local + 30 + zip.readUInt16LE(local + 26);
      seen.push([zip.toString('utf8', at + 46, at + 46 + length), zip.toString('utf8', start, start + size), (zip.readUInt32LE(at + 38) >>> 16) & 0o777]);
      at += 46 + length;
    }
    assert.deepStrictEqual(seen, [['a/é.txt', 'hello', 0o644], ['tool', 'run me', 0o755]]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

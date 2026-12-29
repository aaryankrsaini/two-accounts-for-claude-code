// Writes a .vsix (a zip) without outside tools. Files are stored uncompressed.
const fs = require('fs');
const zlib = require('zlib');

const TABLE = new Int32Array(256).map((_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1;
  return n;
});
function slowCrc(chunk, start) {
  let c = ~start;
  for (let i = 0; i < chunk.length; i++) c = TABLE[(c ^ chunk[i]) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}
const crc32 = zlib.crc32 ?? slowCrc; // zlib has it from Node 22.2

function header(central, { name, crc, size, mode, offset }) {
  const b = Buffer.alloc(central ? 46 : 30);
  let at = b.writeUInt32LE(central ? 0x02014b50 : 0x04034b50, 0);
  if (central) at = b.writeUInt16LE((3 << 8) | 20, at); // made on Unix: keeps "can be run"
  at = b.writeUInt16LE(20, at);
  at = b.writeUInt16LE(0x0800, at); // names are UTF-8
  at = b.writeUInt16LE(0, at);
  at = b.writeUInt16LE(0, at);
  at = b.writeUInt16LE(0x5c21, at); // a fixed date
  at = b.writeUInt32LE(crc, at);
  at = b.writeUInt32LE(size, at);
  at = b.writeUInt32LE(size, at);
  b.writeUInt16LE(name.length, at);
  if (central) {
    b.writeUInt32LE(((0o100000 | mode) << 16) >>> 0, 38);
    b.writeUInt32LE(offset, 42);
  }
  return Buffer.concat([b, name]);
}

// files: a Map from path to { data } or { file }, with an optional mode.
async function writeZip(out, files) {
  const handle = await fs.promises.open(out, 'w');
  try {
    let offset = 0;
    const write = async (chunk) => { await handle.writeFile(chunk); offset += chunk.length; };
    const chunks = ({ data, file }) => (file ? fs.createReadStream(file, { highWaterMark: 1 << 20 }) : [data]);
    const done = [];
    for (const [path, source] of files) {
      const entry = { name: Buffer.from(path), crc: 0, size: 0, mode: source.mode ?? 0o644, offset };
      for await (const chunk of chunks(source)) {
        entry.crc = crc32(chunk, entry.crc);
        entry.size += chunk.length;
      }
      await write(header(false, entry));
      const start = offset;
      for await (const chunk of chunks(source)) await write(chunk);
      if (offset - start !== entry.size) throw new Error(`${path} changed while it was being copied.`);
      done.push(entry);
    }
    const start = offset;
    for (const entry of done) await write(header(true, entry));
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(done.length, 8);
    end.writeUInt16LE(done.length, 10);
    end.writeUInt32LE(offset - start, 12);
    end.writeUInt32LE(start, 16);
    await write(end);
  } finally {
    await handle.close();
  }
}

module.exports = { slowCrc, writeZip };

const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const util = require('util');
const { lock } = require('../lib/account-lock');

process.env.ANTHROPIC_API_KEY = 'fake';
process.env.CLAUDE_CONFIG_DIR = 'account-one';
const { process: p, require: r } = lock(module, 'account-two');
const PRINT = 'process.stdout.write(process.env.CLAUDE_CONFIG_DIR+"|"+(process.env.ANTHROPIC_API_KEY||"none"))';
const WANT = 'account-two|none';

test('the private env points at account 2 and the real one is untouched', () => {
  assert.strictEqual(p.env.CLAUDE_CONFIG_DIR, 'account-two');
  assert.strictEqual(p.env.ANTHROPIC_API_KEY, undefined);
  p.env.TWO_ONLY = 1;
  delete p.env.PATH;
  assert.strictEqual(p.env.TWO_ONLY, '1');
  assert.strictEqual(process.env.TWO_ONLY, undefined);
  assert.strictEqual(process.env.CLAUDE_CONFIG_DIR, 'account-one');
  assert.strictEqual(process.env.ANTHROPIC_API_KEY, 'fake');
  assert.ok(process.env.PATH);
});

test('every way of reaching process gives the private one', () => {
  assert.strictEqual(r('process').env, p.env);
  assert.strictEqual(r('node:process').env, p.env);
  assert.strictEqual(typeof p.hrtime.bigint(), 'bigint');
  assert.strictEqual(p.cwd(), process.cwd());
});

test('env names ignore case on Windows, as the real one does', { skip: process.platform !== 'win32' }, () => {
  p.env.Some_Name = 'v';
  assert.strictEqual(p.env.SOME_NAME, 'v');
  assert.ok('some_name' in p.env);
  p.env.SOME_NAME = 'w';
  assert.strictEqual(Object.keys(p.env).filter((k) => k.toLowerCase() === 'some_name').length, 1);
});

test('programs started without an env still get account 2', async () => {
  const cp = r('child_process');
  const node = process.execPath;
  assert.strictEqual(cp.execFileSync(node, ['-e', PRINT]).toString(), WANT);
  assert.strictEqual(cp.spawnSync(node, ['-e', PRINT], { cwd: __dirname }).stdout.toString(), WANT);
  assert.strictEqual((await util.promisify(cp.execFile)(node, ['-e', PRINT])).stdout, WANT);
  assert.strictEqual(await new Promise((ok) => cp.execFile(node, ['-e', PRINT], (_e, out) => ok(out))), WANT);
  const child = r('node:child_process').spawn(node, ['-e', PRINT]);
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  await new Promise((ok) => child.on('close', ok));
  assert.strictEqual(out, WANT);
});

test('an explicit env is passed through', () => {
  const out = r('child_process').execFileSync(process.execPath, ['-e', PRINT], { env: { ...process.env, CLAUDE_CONFIG_DIR: 'mine' } });
  assert.strictEqual(out.toString(), 'mine|fake');
});

test('ordinary modules still load', () => assert.strictEqual(r('path'), path));

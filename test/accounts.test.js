const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const a = require('../lib/accounts');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'two-accounts-'));
const touch = (f) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, ''); return f; };

test('account 2 folder is separate from the default one', () => {
  assert.strictEqual(a.accountTwoDir('H'), path.join('H', '.claude-account-2'));
});

test('env points at account 2 and removes inherited login overrides', () => {
  const env = a.accountTwoEnv('D', {
    Path: 'x', anthropic_api_key: 'k', CLAUDE_CODE_SESSION_ID: 's', CLAUDECODE: '1',
    CLAUDE_CODE_SSE_PORT: '1234', CLAUDE_CONFIG_DIR: 'other',
  });
  assert.strictEqual(env.CLAUDE_CONFIG_DIR, 'D');
  assert.strictEqual(env.anthropic_api_key, null);
  assert.strictEqual(env.CLAUDE_CODE_SESSION_ID, null);
  assert.strictEqual(env.CLAUDECODE, null);
  for (const k of ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'CLAUDE_CODE_OAUTH_TOKEN']) assert.strictEqual(env[k], null);
  assert.ok(!('CLAUDE_CODE_SSE_PORT' in env), 'editor connection is kept');
  assert.ok(!('Path' in env));
});

test('program lookup: bundled, then local install, then PATH', () => {
  const home = tmp(), ext = tmp();
  assert.deepStrictEqual(a.findClaude(ext, home, 'win32'), { file: 'claude', bundled: false });
  const local = touch(path.join(home, '.local', 'bin', 'claude.exe'));
  assert.deepStrictEqual(a.findClaude(undefined, home, 'win32'), { file: local, bundled: false });
  const own = touch(path.join(ext, 'resources', 'native-binary', 'claude.exe'));
  assert.deepStrictEqual(a.findClaude(ext, home, 'win32'), { file: own, bundled: true });
});

test('prepare creates the folder, links ide, and is safe to repeat', () => {
  const home = tmp();
  const dir = a.prepareAccountTwo(home);
  a.prepareAccountTwo(home);
  touch(path.join(home, '.claude', 'ide', '1.lock'));
  assert.ok(fs.existsSync(path.join(dir, 'ide', '1.lock')));
  assert.deepStrictEqual(fs.readdirSync(dir), ['ide'], 'nothing else is shared');
});

test('prepare leaves an existing ide folder alone', () => {
  const home = tmp();
  const kept = touch(path.join(home, '.claude-account-2', 'ide', 'mine.lock'));
  a.prepareAccountTwo(home);
  assert.ok(fs.existsSync(kept));
});

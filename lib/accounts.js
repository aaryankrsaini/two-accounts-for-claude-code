const fs = require('fs');
const path = require('path');

// Any of these would silently override account 2's own login.
const LOGIN_OVERRIDES = ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'CLAUDE_CODE_OAUTH_TOKEN'];

function accountTwoDir(home) {
  return path.join(home, '.claude-account-2');
}

// Terminal env: a null value removes an inherited variable.
function accountTwoEnv(dir, inherited) {
  const env = {};
  for (const name of LOGIN_OVERRIDES) env[name] = null;
  for (const name of Object.keys(inherited)) {
    const upper = name.toUpperCase();
    if (upper === 'CLAUDE_CODE_SSE_PORT') continue; // how Claude finds this editor window
    if (LOGIN_OVERRIDES.includes(upper) || /^CLAUDE(CODE$|_)/.test(upper)) env[name] = null;
  }
  env.CLAUDE_CONFIG_DIR = dir;
  return env;
}

function findClaude(officialExtensionPath, home, platform) {
  const exe = platform === 'win32' ? 'claude.exe' : 'claude';
  if (officialExtensionPath) {
    const file = path.join(officialExtensionPath, 'resources', 'native-binary', exe);
    if (fs.existsSync(file)) return { file, bundled: true };
  }
  const local = path.join(home, '.local', 'bin', exe);
  return fs.existsSync(local) ? { file: local, bundled: false } : { file: 'claude', bundled: false };
}

function prepareAccountTwo(home) {
  const dir = accountTwoDir(home);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  // Share only the editor connection files, so account 2 can show diffs in the editor.
  const source = path.join(home, '.claude', 'ide');
  const link = path.join(dir, 'ide');
  try {
    fs.mkdirSync(source, { recursive: true, mode: 0o700 });
    if (!fs.existsSync(link)) fs.symlinkSync(source, link, 'junction');
  } catch (err) {
    console.warn('Claude Two Accounts: account 2 will run without editor diffs:', err.message);
  }
  return dir;
}

module.exports = { accountTwoDir, accountTwoEnv, findClaude, prepareAccountTwo };

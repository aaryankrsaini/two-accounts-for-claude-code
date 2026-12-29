// Gives the copied panel its own `process.env`, fixed to account 2.
// Both panels share one host process, so the real process.env must never change.
const os = require('os');
const util = require('util');
const realChildProcess = require('child_process');
const { accountTwoEnv, prepareAccountTwo } = require('./accounts');

function privateEnv(values, ignoreCase) {
  const store = { ...values };
  const find = (key) => {
    if (!ignoreCase || typeof key !== 'string' || Object.hasOwn(store, key)) return key;
    const lower = key.toLowerCase();
    return Object.keys(store).find((k) => k.toLowerCase() === lower) ?? key;
  };
  return new Proxy(store, {
    get: (t, k) => t[find(k)],
    set: (t, k, v) => { t[find(k)] = String(v); return true; },
    has: (t, k) => find(k) in t,
    deleteProperty: (t, k) => delete t[find(k)],
    getOwnPropertyDescriptor: (t, k) => Object.getOwnPropertyDescriptor(t, find(k)),
  });
}

// Programs started without an explicit env would inherit the real one: account 1.
function lockChildProcess(env) {
  const withEnv = (takesArgs) => (args) => {
    const list = [...args];
    let i = 1;
    if (takesArgs && (Array.isArray(list[1]) || (list[1] == null && list.length > 1))) i = 2;
    if (list[i] == null) list[i] = { env };
    else if (typeof list[i] === 'function') list.splice(i, 0, { env });
    else if (list[i].env == null) list[i] = { ...list[i], env };
    return list;
  };
  const locked = { ...realChildProcess };
  for (const [name, takesArgs] of Object.entries({
    spawn: true, spawnSync: true, execFile: true, execFileSync: true, fork: true, exec: false, execSync: false,
  })) {
    const real = realChildProcess[name];
    const fix = withEnv(takesArgs);
    locked[name] = (...args) => real(...fix(args));
    const promised = real[util.promisify.custom];
    if (promised) locked[name][util.promisify.custom] = (...args) => promised(...fix(args));
  }
  return locked;
}

function lock(module, dir = prepareAccountTwo(os.homedir())) {
  const values = { ...process.env };
  for (const [name, value] of Object.entries(accountTwoEnv(dir, process.env))) {
    if (value === null) delete values[name];
    else values[name] = value;
  }
  const env = privateEnv(values, process.platform === 'win32');
  const lockedProcess = new Proxy(process, {
    get: (t, k) => (k === 'env' ? env : Reflect.get(t, k, t)),
    set: (t, k, v) => k !== 'env' && Reflect.set(t, k, v, t),
  });
  const childProcess = lockChildProcess(env);
  const replaced = { process: lockedProcess, child_process: childProcess };
  const load = (id) => replaced[String(id).replace(/^node:/, '')] ?? module.require(id);
  const { createRequire } = require('module');
  const realRequire = createRequire(module.filename);
  load.resolve = realRequire.resolve;
  load.cache = realRequire.cache;
  load.main = realRequire.main;
  return { process: lockedProcess, require: load };
}

module.exports = { lock };

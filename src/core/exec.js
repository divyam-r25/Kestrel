import { execFile, spawn } from 'node:child_process';

const SECRET_ENV = /(key|token|secret|password|passwd|credential|auth)/i;
/** Children never inherit secrets that happen to be in the assistant's environment. */
const scrubbedEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !SECRET_ENV.test(k)));

// Single choke point for spawning processes: never a shell, bounded time, bounded output.
export function exec(file, args = [], { cwd, timeoutMs = 8000, maxBytes = 1_000_000, env } = {}) {
  return new Promise((resolve, reject) => {
    execFile(file, args, { cwd, timeout: timeoutMs, maxBuffer: maxBytes, windowsHide: true, env: { ...scrubbedEnv(), ...env }, shell: false },
      (err, stdout, stderr) => {
        if (err && err.code === 'ENOENT') return reject(Object.assign(new Error(`${file} not found`), { code: 'ENOENT' }));
        if (err && err.killed) return reject(new Error(`${file} timed out`));
        resolve({ stdout: String(stdout), stderr: String(stderr), code: err ? (typeof err.code === 'number' ? err.code : 1) : 0 });
      });
  });
}

/** Start a GUI app and leave it running (exec() would wait for it to exit and then kill it on timeout). */
export function launchDetached(file, args = []) {
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, { detached: true, stdio: 'ignore', shell: false });
    child.once('error', reject);
    child.once('spawn', () => { child.unref(); resolve({ pid: child.pid }); });
  });
}

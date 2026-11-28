import { appendFileSync, existsSync, readFileSync, mkdirSync, openSync, closeSync, unlinkSync, statSync, renameSync, readSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname } from 'node:path';

// Append-only, hash-chained JSONL. Each entry commits to the previous one, so editing or deleting
// a past line breaks verification. Tamper-EVIDENT, not tamper-proof: someone with disk access can
// rewrite the whole chain. Anchor the head hash elsewhere for stronger guarantees.
//
// Multi-writer safe: the desktop service and the CLI may append at the same time. Every append takes
// a lock file and re-reads the tail from disk first, so two writers can never fork the chain.

const GENESIS = '0'.repeat(64);
const sleepMs = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

export function canonical(v) {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}
const sha = (s) => createHash('sha256').update(s).digest('hex');

export class AuditLog {
  constructor(path, { clock = () => new Date().toISOString() } = {}) {
    this.path = path;
    this.clock = clock;
    this.size = -1;
    mkdirSync(dirname(path), { recursive: true });
    const { valid, brokenAt } = AuditLog.verify(path);
    if (!valid) throw new Error(`audit log is corrupt at entry ${brokenAt}; refusing to append`);
    this.#sync();
  }

  #withLock(fn) {
    const lock = `${this.path}.lock`;
    const deadline = Date.now() + 3000;
    let fd;
    for (;;) {
      try { fd = openSync(lock, 'wx'); break; } catch (e) {
        if (e.code !== 'EEXIST') throw e;
        try { if (Date.now() - statSync(lock).mtimeMs > 5000) unlinkSync(lock); } catch { /* raced */ }
        if (Date.now() > deadline) throw new Error('audit log is busy');
        sleepMs(5);
      }
    }
    try { return fn(); } finally { closeSync(fd); try { unlinkSync(lock); } catch { /* ignore */ } }
  }

  // Re-read the chain head if another writer changed the file since we last looked.
  #sync() {
    const size = existsSync(this.path) ? statSync(this.path).size : 0;
    if (size === this.size) return;
    if (size === 0) { this.seq = 0; this.head = GENESIS; this.size = 0; return; }
    const last = AuditLog.#tail(this.path, size);
    this.seq = last.seq; this.head = last.hash; this.size = size;
  }

  static #tail(path, size) {
    const fd = openSync(path, 'r');
    try {
      const len = Math.min(size, 65536);
      const buf = Buffer.alloc(len);
      readSync(fd, buf, 0, len, size - len);
      const text = buf.toString('utf8').trimEnd();
      const nl = text.lastIndexOf('\n');
      if (nl < 0 && len < size) return JSON.parse(readFileSync(path, 'utf8').trimEnd().split('\n').at(-1));
      return JSON.parse(text.slice(nl + 1));
    } finally { closeSync(fd); }
  }

  append(body) {
    return this.#withLock(() => {
      this.#sync();
      const entry = { seq: this.seq + 1, ts: this.clock(), ...body, prev: this.head };
      entry.hash = sha(canonical(entry));
      const line = JSON.stringify(entry) + '\n';
      appendFileSync(this.path, line);
      this.seq = entry.seq; this.head = entry.hash; this.size += Buffer.byteLength(line);
      return entry;
    });
  }

  /** Move the current log aside (never deletes evidence) and start a new chain that records the old head. */
  archive() {
    return this.#withLock(() => {
      this.#sync();
      if (this.seq === 0) return { archivedTo: null };
      const archivedTo = this.path.replace(/\.jsonl$/, '') + `-archived-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`;
      const previousHead = this.head, previousEntries = this.seq;
      renameSync(this.path, archivedTo);
      this.seq = 0; this.head = GENESIS; this.size = 0;
      return { archivedTo, previousHead, previousEntries };
    });
  }

  static read(path, { limit = null } = {}) {
    if (!existsSync(path)) return [];
    const all = readFileSync(path, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    return limit ? all.slice(-limit) : all;
  }

  static verify(path) {
    if (!existsSync(path)) return { valid: true, entries: 0, brokenAt: null };
    let prev = GENESIS;
    let i = 0;
    for (const line of readFileSync(path, 'utf8').split('\n').filter(Boolean)) {
      i++;
      let e;
      try { e = JSON.parse(line); } catch { return { valid: false, entries: i - 1, brokenAt: i }; }
      const { hash, ...rest } = e;
      if (e.seq !== i || e.prev !== prev || sha(canonical(rest)) !== hash) return { valid: false, entries: i - 1, brokenAt: i };
      prev = hash;
    }
    return { valid: true, entries: i, brokenAt: null };
  }
}

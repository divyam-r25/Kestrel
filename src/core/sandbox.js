import { realpathSync, lstatSync, existsSync } from 'node:fs';
import { resolve, relative, isAbsolute, sep, join, basename, dirname } from 'node:path';

// Filesystem containment. A path is usable only if
//  1. its REAL location (symlinks resolved) is inside a user-approved root, AND
//  2. it is not a credential store or the assistant's own data (a root such as the home folder
//     would otherwise expose ~/.ssh, ~/.aws, browser profiles, config.json, audit.jsonl, memory.db).

const PROTECTED_DIRS = ['.ssh', '.aws', '.gnupg', '.kube', '.azure', '.docker', '.kestrel', '.password-store'];
const PROTECTED_SUBPATHS = [
  '.config/gcloud', 'appdata/roaming/microsoft/credentials', 'appdata/roaming/microsoft/protect',
  'appdata/local/google/chrome/user data', 'appdata/local/microsoft/edge/user data',
  'appdata/roaming/mozilla/firefox/profiles', 'appdata/roaming/gnupg',
];
const PROTECTED_FILE = /^(id_(rsa|dsa|ecdsa|ed25519)|.*\.(pem|key|pfx|p12|kdbx|ppk)|\.npmrc|\.netrc|\.git-credentials|\.pypirc|credentials|credentials\.json|token\.json|login data|cookies|local state|web data|\.env(\..*)?)$/i;

const inside = (child, parent) => { const r = relative(parent, child); return r === '' || (!r.startsWith('..') && !isAbsolute(r)); };

export function isProtectedPath(p, protectedPaths = []) {
  const norm = resolve(p).split(sep).join('/').replace(/\\/g, '/').toLowerCase(); // treat both separators alike (conservative)
  const parts = norm.split('/').filter(Boolean);
  if (parts.some((s) => PROTECTED_DIRS.includes(s))) return true;
  if (PROTECTED_SUBPATHS.some((s) => norm.includes(`/${s}`))) return true;
  if (PROTECTED_FILE.test(parts.at(-1) ?? '')) return true;
  for (const pp of protectedPaths) {
    let r; try { r = realpathSync(pp); } catch { r = resolve(pp); }
    if (inside(resolve(p), r) || inside(resolve(p), resolve(pp))) return true;
  }
  return false;
}

export function resolveInRoots(p, roots, { protectedPaths = [], allowProtected = false } = {}) {
  const abs = resolve(p);
  let real;
  try { real = realpathSync(abs); } catch { throw new Error(`path does not exist: ${p}`); }
  const ok = roots.some((root) => { try { return inside(real, realpathSync(root)); } catch { return false; } });
  if (!ok) throw new Error(`path is outside the folders you allowed: ${p}`);
  if (!allowProtected && isProtectedPath(real, protectedPaths)) throw new Error('path is protected (credentials or assistant data)');
  return real;
}

/** Resolve a path that may not exist yet (move/copy destination). Never follows an existing symlink at the target. */
export function resolveForWrite(p, roots, opts = {}) {
  let cur = resolve(p);
  const rest = [];
  while (!existsSync(cur)) {
    const parent = dirname(cur);
    if (parent === cur) throw new Error(`path does not exist: ${p}`);
    rest.unshift(basename(cur));
    cur = parent;
  }
  const anchor = resolveInRoots(cur, roots, opts);
  const full = join(anchor, ...rest);
  if (!opts.allowProtected && isProtectedPath(full, opts.protectedPaths)) throw new Error('path is protected (credentials or assistant data)');
  let exists = false, isSymlink = false;
  try { const st = lstatSync(full); exists = true; isSymlink = st.isSymbolicLink(); } catch { /* does not exist */ }
  return { full, exists, isSymlink };
}

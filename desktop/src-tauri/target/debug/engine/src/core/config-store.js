import { readFileSync, writeFileSync, existsSync, renameSync, mkdirSync, statSync } from 'node:fs';
import { join, dirname, isAbsolute, parse, win32 } from 'node:path';

const isAbs = (p) => isAbsolute(p) || win32.isAbsolute(p);
import { homedir } from 'node:os';
import { generateConfig, buildPersona, ROLES, TONES, PRIVACY, STRICTNESS, NAME_RE } from './config.js';
import { isProtectedPath } from './sandbox.js';

// config.json is DATA that may come from the internet (website download, a friend, a forum post).
// It is therefore sanitised on every load: unknown skills are dropped, the persona is rebuilt locally,
// and power-granting fields (autoApprove, unlockedBlocked) are NEVER read from it. Those live in
// local.json, which only the desktop UI can change after an explicit user action.

export function writeJsonAtomic(path, obj) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(obj, null, 2));
  renameSync(tmp, path);
}

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

export function sanitizeConfig(raw, skills) {
  const issues = [];
  const known = new Map(skills.map((s) => [s.name, s]));
  const base = generateConfig({ assistantName: 'Assistant', role: 'general' }, skills);
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return { config: base, issues: ['config is not an object; using defaults'] };

  const a = raw.assistant ?? {};
  const name = typeof a.name === 'string' && NAME_RE.test(a.name.trim()) ? a.name.trim() : (issues.push('invalid assistant name; using default'), base.assistant.name);
  const role = ROLES.includes(a.role) ? a.role : 'general';
  const tone = TONES.includes(a.tone) ? a.tone : 'concise';
  const mode = PRIVACY.includes(raw.privacy?.mode) ? raw.privacy.mode : 'offline';
  const strictness = STRICTNESS.includes(raw.policy?.strictness) ? raw.policy.strictness : 'balanced';
  let enabled = Array.isArray(raw.skills?.enabled) ? raw.skills.enabled.filter((n) => typeof n === 'string' && known.has(n) && known.get(n).tier !== 'blocked') : null;
  if (enabled === null) { issues.push('skills.enabled missing; using the general pack'); enabled = base.skills.enabled; }
  if (raw.skills?.autoApprove?.length || raw.skills?.unlockedBlocked?.length) issues.push('ignored autoApprove/unlockedBlocked in config.json (power can only be granted locally)');
  const hw = raw.hardware && raw.hardware.llm && ['lite', 'standard', 'pro'].includes(raw.hardware.tier) ? raw.hardware : { autoDetect: true };

  return {
    issues,
    config: {
      version: 1,
      assistant: { name, role, tone, persona: buildPersona({ name, role, tone }) },
      packs: Array.isArray(raw.packs) ? raw.packs.filter((p) => ['core', 'dev', 'student'].includes(p)) : base.packs,
      skills: { enabled, autoApprove: [], unlockedBlocked: [] },
      privacy: { mode, cloudModelAllowed: mode === 'hybrid' },
      policy: { strictness },
      hardware: hw,
      warnings: [],
    },
  };
}

export function loadConfig(dataDir, skills) {
  const path = join(dataDir, 'config.json');
  if (!existsSync(path)) return { config: sanitizeConfig({}, skills).config, issues: [], fresh: true };
  try { return { ...sanitizeConfig(readJson(path), skills), fresh: false }; }
  catch { return { config: sanitizeConfig({}, skills).config, issues: ['config.json is not valid JSON; using safe defaults (your file was left untouched)'], fresh: true }; }
}

// ── local.json: settings only the user can change from the desktop UI ──
export function loadLocal(dataDir, skills) {
  const path = join(dataDir, 'local.json');
  const empty = { autoApprove: [], unlockedBlocked: [], roots: [], extraApps: {} };
  if (!existsSync(path)) return empty;
  try {
    const r = readJson(path), known = new Set(skills.map((s) => s.name));
    return {
      autoApprove: (r.autoApprove ?? []).filter((n) => known.has(n)),
      unlockedBlocked: (r.unlockedBlocked ?? []).filter((n) => known.has(n)),
      roots: (r.roots ?? []).filter((p) => typeof p === 'string' && isAbs(p)),
      extraApps: Object.fromEntries(Object.entries(r.extraApps ?? {}).filter(([k, v]) => /^[a-z0-9-]{1,30}$/.test(k) && typeof v === 'string' && isAbs(v) && /\.exe$/i.test(v))),
    };
  } catch { return empty; }
}
export const saveLocal = (dataDir, local) => writeJsonAtomic(join(dataDir, 'local.json'), local);

// ── allowed folders ──
export function defaultRoots() {
  return ['Documents', 'Downloads', 'Desktop'].map((d) => join(homedir(), d)).filter((p) => { try { return statSync(p).isDirectory(); } catch { return false; } });
}
export function validateRoot(p, dataDir) {
  if (typeof p !== 'string' || !isAbsolute(p)) throw new Error('folder must be an absolute path');
  let st; try { st = statSync(p); } catch { throw new Error('folder does not exist'); }
  if (!st.isDirectory()) throw new Error('not a folder');
  if (parse(p).root === p) throw new Error('a whole drive cannot be allowed; choose a specific folder');
  if (isProtectedPath(p, [dataDir])) throw new Error('that folder holds credentials or assistant data');
  return p;
}

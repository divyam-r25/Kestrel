#!/usr/bin/env node
/**
 * Kestrel core service: started by the desktop shell, speaks JSON-RPC 2.0 over stdio.
 *
 * Requests (client -> service):
 *   status.get, skills.list
 *   chat.send {message, sessionId?} | chat.cancel {sessionId?} | chat.reset {sessionId?}
 *   approval.respond {id, approved}
 *   config.get | config.update {patch} | config.import {config} | config.setup {answers}
 *   roots.list | roots.add {path} | roots.remove {path}
 *   audit.list {limit?} | audit.verify | audit.archive
 *   memory.list {query?, kind?, limit?} | memory.delete {id} | memory.export | memory.clear {confirm:true}
 *
 * Notifications (service -> client), method name is the event type:
 *   chat.token {text} | chat.tool {name, ok, evidence, limits} | chat.final {text} | chat.error {message} | chat.cancelled
 *   approval.request {id, skill, args, reason, tainted, sources, sessionId} | approval.closed {id, approved, why}
 */
import { join } from 'node:path';
import { homedir } from 'node:os';
import { readFileSync, mkdirSync } from 'node:fs';
import { delimiter } from 'node:path';
import { createAssistant } from '../src/app.js';
import { Session } from '../src/core/taint.js';
import { AuditLog } from '../src/core/audit.js';
import { ALL_SKILLS } from '../src/skills/index.js';
import { runAgent, trimHistory } from '../src/agent/loop.js';
import { OllamaProvider, ProviderError } from '../src/agent/providers.js';
import { JsonRpcServer, rpcError } from '../src/ipc/server.js';
import { loadConfig, loadLocal, saveLocal, writeJsonAtomic, defaultRoots, validateRoot, sanitizeConfig } from '../src/core/config-store.js';
import { generateConfig, buildPersona, TONES, PRIVACY, STRICTNESS, NAME_RE } from '../src/core/config.js';
import { detect } from '../src/core/hardware.js';

const VERSION = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
const dataDir = process.env.KESTREL_HOME ?? join(homedir(), '.kestrel');
mkdirSync(dataDir, { recursive: true });
const log = (...a) => process.stderr.write(`[kestrel-core] ${a.join(' ')}\n`);
process.on('unhandledRejection', (e) => log('unhandled rejection:', e?.stack ?? e));

// ── config (sanitised on every load; downloaded files can never grant power) ──
const loaded = loadConfig(dataDir, ALL_SKILLS);
let config = loaded.config;
const configIssues = [...loaded.issues];
let local = loadLocal(dataDir, ALL_SKILLS);
const configPath = join(dataDir, 'config.json');
if (config.hardware.autoDetect) { config.hardware = { ...detect(), autoDetect: false }; writeJsonAtomic(configPath, config); }

const envRootList = (process.env.KESTREL_ROOTS ?? '').split(delimiter).filter(Boolean);
const envRoots = envRootList.length ? envRootList : null;
const rootList = () => envRoots ?? [...new Set([...defaultRoots(), ...local.roots])];
const roots = rootList();

const rpc = new JsonRpcServer();
const emit = (type, data = {}) => rpc.notify(type, data);

// ── approvals: UI answers with approval.respond {id, approved}; unanswered requests expire (deny) ──
const approvals = new Map();
let approvalSeq = 0;
const APPROVAL_TIMEOUT_MS = Number(process.env.KESTREL_APPROVAL_TIMEOUT_MS ?? 120_000);
const requestApproval = (req) => new Promise((resolve) => {
  const id = ++approvalSeq;
  const finish = (approved, why) => {
    if (!approvals.has(id)) return;
    clearTimeout(timer); approvals.delete(id); resolve(approved);
    emit('approval.closed', { id, approved, why });
  };
  const timer = setTimeout(() => finish(false, 'expired'), APPROVAL_TIMEOUT_MS);
  approvals.set(id, { finish, sessionId: req.sessionId });
  emit('approval.request', { id, ...req });
});

const app = createAssistant({ dataDir, config: { ...config, skills: { ...config.skills, autoApprove: local.autoApprove, unlockedBlocked: local.unlockedBlocked } }, roots, approver: requestApproval, extraApps: local.extraApps });

// ── model provider chosen from the hardware plan ──
const modelFor = (hw) => process.env.KESTREL_MODEL ?? (hw.tier === 'lite' ? 'llama3.2:3b' : 'llama3.1:8b');
const provider = new OllamaProvider({ model: modelFor(config.hardware), host: process.env.KESTREL_OLLAMA_HOST ?? 'http://127.0.0.1:11434', numCtx: config.hardware.llm?.contextTokens ?? 4096 });

// ── conversations: each has its own taint state and history ──
const sessions = new Map();
const getConv = (id = 'default') => { if (!sessions.has(id)) sessions.set(id, { session: new Session(), history: [], run: null }); return sessions.get(id); };
const cancelConv = (conv) => {
  conv.run?.ac.abort();
  for (const a of approvals.values()) if (a.sessionId === conv.session.id) a.finish(false, 'cancelled');
};
const friendly = (e) => (e instanceof ProviderError ? e.message : `Something went wrong: ${e.message}`);

rpc.on('status.get', async () => ({
  version: VERSION, assistant: config.assistant.name, privacyMode: config.privacy.mode, strictness: config.policy.strictness,
  hardware: config.hardware, model: provider.model, roots: rootList(), configIssues, ollama: await provider.ping(),
}));

rpc.on('ollama.health', () => provider.healthCheck());

rpc.on('skills.list', () => ALL_SKILLS.map((s) => ({ name: s.name, tier: s.tier, pack: s.pack, description: s.description, enabled: app.policy.isEnabled(s.name) && s.tier !== 'blocked' })));

rpc.on('chat.send', async ({ message, sessionId = 'default' }) => {
  if (typeof message !== 'string' || !message.trim()) throw rpcError(-32602, 'message is required');
  const conv = getConv(sessionId);
  if (conv.run) throw rpcError(-32001, 'a request is already running; cancel it first');
  const ac = new AbortController();
  conv.run = { ac };
  const text = message.trim().slice(0, 8000);
  try {
    const out = await runAgent({
      provider, registry: app.registry, session: conv.session, userText: text, history: conv.history,
      systemPrompt: buildPersona(config.assistant), profile: config.hardware.schemaProfile ?? 'compact', maxSteps: 8, signal: ac.signal,
      onEvent: ({ type, ...data }) => { if (!ac.signal.aborted) emit(`chat.${type}`, data); },
    });
    if (out.cancelled || ac.signal.aborted) { emit('chat.cancelled'); return { cancelled: true, text: '' }; }
    conv.history.push({ role: 'user', content: text }, { role: 'assistant', content: out.text });
    trimHistory(conv.history);
    emit('chat.final', { text: out.text, tainted: conv.session.tainted });
    return { text: out.text, tainted: conv.session.tainted };
  } catch (e) {
    if (ac.signal.aborted) { emit('chat.cancelled'); return { cancelled: true, text: '' }; }
    emit('chat.error', { message: friendly(e) });
    throw rpcError(-32000, friendly(e));
  } finally { conv.run = null; }
});

rpc.on('chat.cancel', ({ sessionId = 'default' } = {}) => { const c = sessions.get(sessionId); const running = !!c?.run; if (c) cancelConv(c); return { cancelled: running }; });
rpc.on('chat.reset', ({ sessionId = 'default' } = {}) => { const c = sessions.get(sessionId); if (c) cancelConv(c); sessions.set(sessionId, { session: new Session(), history: [], run: null }); return { ok: true }; });

rpc.on('approval.respond', ({ id, approved }) => {
  const a = approvals.get(Number(id));
  if (!a) throw rpcError(-32602, 'that approval request is no longer pending');
  a.finish(approved === true, 'user');
  return { ok: true };
});

// ── config ──
const persist = () => writeJsonAtomic(configPath, config);
rpc.on('config.get', () => ({ ...config, assistant: { ...config.assistant, persona: undefined }, local: { roots: rootList(), autoApprove: local.autoApprove } }));
rpc.on('config.update', ({ patch }) => {
  const p = patch ?? {};
  if (typeof p !== 'object' || Array.isArray(p) || p === null) throw rpcError(-32602, 'patch must be an object');
  if (p.assistant?.name !== undefined) { if (!NAME_RE.test(String(p.assistant.name).trim())) throw rpcError(-32602, 'name must be 2-24 letters or numbers'); config.assistant.name = String(p.assistant.name).trim(); }
  if (p.assistant?.tone !== undefined) { if (!TONES.includes(p.assistant.tone)) throw rpcError(-32602, `tone must be one of ${TONES}`); config.assistant.tone = p.assistant.tone; }
  if (p.privacy?.mode !== undefined) { if (!PRIVACY.includes(p.privacy.mode)) throw rpcError(-32602, `privacy mode must be one of ${PRIVACY}`); config.privacy = { mode: p.privacy.mode, cloudModelAllowed: p.privacy.mode === 'hybrid' }; app.policy.setPrivacyMode(p.privacy.mode); }
  if (p.policy?.strictness !== undefined) { if (!STRICTNESS.includes(p.policy.strictness)) throw rpcError(-32602, `strictness must be one of ${STRICTNESS}`); config.policy = { strictness: p.policy.strictness }; app.policy.setStrictness(p.policy.strictness); }
  config.assistant.persona = buildPersona(config.assistant);
  persist();
  return { ok: true };
});
const applyNewConfig = (next) => {
  config = next; if (config.hardware.autoDetect) config.hardware = { ...detect(), autoDetect: false };
  app.policy.enabled = new Set(config.skills.enabled); app.policy.setPrivacyMode(config.privacy.mode); app.policy.setStrictness(config.policy.strictness);
  persist();
};
rpc.on('config.setup', (params) => {
  // Accept { answers } (CLI) or a direct config patch { assistant, privacy, … } (onboarding)
  const answers = params?.answers ?? params ?? {};
  applyNewConfig(generateConfig(answers, ALL_SKILLS));
  return { ok: true, warnings: config.warnings };
});
rpc.on('config.import', ({ config: raw }) => { const s = sanitizeConfig(raw, ALL_SKILLS); applyNewConfig(s.config); return { ok: true, issues: s.issues }; });

// ── allowed folders ──
rpc.on('roots.list', () => ({ roots: rootList(), editable: !envRoots }));
rpc.on('roots.add', ({ path }) => {
  if (envRoots) throw rpcError(-32000, 'folders are fixed by KESTREL_ROOTS');
  try { validateRoot(path, dataDir); } catch (e) { throw rpcError(-32602, e.message); }
  local = { ...local, roots: [...new Set([...local.roots, path])] }; saveLocal(dataDir, local); app.ctx.roots = rootList();
  return { roots: app.ctx.roots };
});
rpc.on('roots.remove', ({ path }) => { local = { ...local, roots: local.roots.filter((r) => r !== path) }; saveLocal(dataDir, local); app.ctx.roots = rootList(); return { roots: app.ctx.roots }; });

// ── audit & memory ──
rpc.on('audit.list', ({ limit = 50 } = {}) => AuditLog.read(join(dataDir, 'audit.jsonl'), { limit: Math.min(Number(limit) || 50, 500) }).reverse());
rpc.on('audit.verify', () => AuditLog.verify(join(dataDir, 'audit.jsonl')));
rpc.on('audit.archive', () => app.audit.archive());

rpc.on('memory.list', ({ query = '', kind = null, limit = 50 } = {}) => (query ? app.memory.recall(query, { limit, kind }) : app.memory.all({ limit: Math.min(Number(limit) || 50, 1000), kind })));
rpc.on('memory.delete', ({ id }) => ({ deleted: app.memory.forget(Number(id)) }));
rpc.on('memory.export', () => app.memory.all());
rpc.on('memory.clear', ({ confirm }) => { if (confirm !== true) throw rpcError(-32602, 'confirm: true is required'); return { deleted: app.memory.clear() }; });

rpc.listen(process.stdin, process.stdout);
log(`started v${VERSION}; model=${provider.model}; roots=${roots.length}; privacy=${config.privacy.mode}`);

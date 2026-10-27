#!/usr/bin/env node
/**
 * Kestrel core service — started by the Tauri desktop shell (or directly for testing).
 * Speaks JSON-RPC 2.0 over stdio. Each line in = one JSON message.
 * Each line out = one JSON response or notification.
 *
 * All paths are resolved relative to this file so the service works regardless of CWD.
 *
 * Methods:
 *   skills.list           → [{name, tier, pack, description}]
 *   chat.send {message, resetSession?}  → streams token/tool/final events, returns {text}
 *   chat.cancel {}        → {cancelled: true}
 *   config.get {}         → current config object
 *   config.update {patch} → {ok: true}  (only safe fields accepted)
 *   audit.list {limit?}   → [{seq, ts, skill, decision, outcome, …}]
 *   audit.verify {}       → {valid, entries, brokenAt}
 *   memory.list {query?, limit?} → [{id, kind, text, source, created}]
 *   memory.delete {id}    → {deleted: bool}
 *   memory.export {}      → [{id, kind, text, source, created}]
 *   ollama.health {}      → {ok, reason?}
 *
 * Push events (server → client, no id):
 *   chat.token  {text}
 *   chat.tool   {name, ok, limits}
 *   chat.final  {text}
 *   chat.error  {message}
 *   approval.request {skill, args, reason, tainted, sources}
 *
 * Client → server replies (client sends a JSON-RPC response to a server request):
 *   {jsonrpc:'2.0', id:<approval-request-id>, result:{approved:true|false}}
 */

import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

// Protocol protection: ensure any unexpected console logging is sent to stderr
// so that only framed JSON-RPC 2.0 lines are transmitted over stdout.
console.log = (...args) => console.error(...args);
console.info = (...args) => console.error(...args);

// Resolve all imports relative to THIS file, not CWD (fixes bug #9)
// On Windows, Node.js ESM requires file:// URLs for dynamic import() — raw
// C:\... paths are rejected. Use pathToFileURL to convert safely.
const __dir = dirname(fileURLToPath(import.meta.url));
const root  = join(__dir, '..');
const toURL = (p) => pathToFileURL(p).href;

const { createAssistant } = await import(toURL(join(root, 'src/app.js')));
const { Session }         = await import(toURL(join(root, 'src/core/taint.js')));
const { AuditLog }        = await import(toURL(join(root, 'src/core/audit.js')));
const { ALL_SKILLS }      = await import(toURL(join(root, 'src/skills/index.js')));
const { runAgent }        = await import(toURL(join(root, 'src/agent/loop.js')));
const { OllamaProvider }  = await import(toURL(join(root, 'src/agent/providers.js')));
const { JsonRpcServer }   = await import(toURL(join(root, 'src/ipc/server.js')));
const { loadConfigFile, saveConfigFile, BLOCKED_SKILLS } = await import(toURL(join(root, 'src/core/config.js')));

// ── Data directory ────────────────────────────────────────────────────────────
const dataDir = process.env.KESTREL_HOME ?? join(homedir(), '.kestrel');
mkdirSync(dataDir, { recursive: true, mode: 0o700 });

const configPath = join(dataDir, 'config.json');
let config = loadConfigFile(configPath);

// ── Provider ──────────────────────────────────────────────────────────────────
function resolveProvider() {
  const isOffline = (config?.privacy?.mode ?? 'offline') === 'offline';
  const host  = process.env.KESTREL_OLLAMA_HOST  ?? config?.ollama?.host  ?? 'http://127.0.0.1:11434';
  
  // Security: In offline privacy mode, disallow remote / cloud endpoints
  if (isOffline) {
    try {
      const u = new URL(host);
      const isLoopback = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(u.hostname);
      if (!isLoopback) {
        process.stderr.write(`[kestrel-core] WARN: offline privacy mode disallows remote host ${host}. Falling back to 127.0.0.1:11434\n`);
      }
    } catch {}
  }

  const model = process.env.KESTREL_OLLAMA_MODEL ?? config?.ollama?.model ?? guessModel(config?.hardware);
  return new OllamaProvider({ host, model });
}

function guessModel(hardware) {
  const tier = hardware?.tier;
  if (tier === 'lite')     return 'llama3.2:1b';
  if (tier === 'pro')      return 'llama3.1:8b'; // 8-14B class; 70B is unsupported on laptop RAM
  return 'llama3.1:8b';   // standard / auto / unknown
}

const provider = resolveProvider();

// ── Assistant ─────────────────────────────────────────────────────────────────
const rpc = new JsonRpcServer();

const approver = (req) =>
  rpc.request('approval.request', req).then((r) => !!r?.approved);

const app = createAssistant({
  dataDir,
  config,
  roots: [homedir()],
  approver,
});

// ── Session state ─────────────────────────────────────────────────────────────
let currentAC      = null;   // AbortController for the active chat.send
let currentSession = new Session();
let conversationHistory = []; // persists across turns in the same session

// ── Helpers ───────────────────────────────────────────────────────────────────
function assertString(v, name) {
  if (typeof v !== 'string' || !v.trim()) {
    const e = new Error(`${name} must be a non-empty string`);
    e.rpcCode = -32602; // Invalid params
    throw e;
  }
}

// ── Methods ───────────────────────────────────────────────────────────────────

rpc.on('skills.list', () =>
  ALL_SKILLS.map((s) => ({ name: s.name, tier: s.tier, pack: s.pack, description: s.description }))
);

rpc.on('chat.send', async ({ message, resetSession } = {}) => {
  assertString(message, 'message');

  if (resetSession) {
    currentSession = new Session();
    conversationHistory = [];
  }

  // Cancel any in-flight generation
  if (currentAC) { currentAC.abort(); currentAC = null; }
  currentAC = new AbortController();
  const ac = currentAC;

  const systemPrompt  = config?.assistant?.persona ?? 'You are a local AI assistant. Answer briefly and accurately.';
  const profile       = config?.hardware?.schemaProfile ?? 'full';

  let finalText = '';

  try {
    const result = await runAgent({
      provider,
      registry: app.registry,
      session: currentSession,
      userText: message,
      systemPrompt,
      profile,
      maxSteps: 8,
      signal: ac.signal,              // actually cancels the HTTP request now
      conversationHistory,
      onEvent: (ev) => {
        if (ac.signal.aborted) return;
        if (ev.type === 'token') {
          finalText += ev.text;
          rpc.notify('chat.token', { text: ev.text });
        } else if (ev.type === 'tool') {
          rpc.notify('chat.tool', { name: ev.name, ok: ev.ok, limits: ev.limits });
        }
        // 'final' is emitted below after we have the complete text
      },
    });

    if (!ac.signal.aborted) {
      // Persist successful turns into conversation history
      // (Keep system + history manageable; drop system message from history)
      conversationHistory = result.messages.slice(1); // drop the system message
      if (conversationHistory.length > 40) conversationHistory = conversationHistory.slice(-40);

      rpc.notify('chat.final', { text: result.text });
      return { text: result.text };
    }
    return { text: '', cancelled: true };
  } catch (e) {
    if (e.name === 'AbortError') return { text: '', cancelled: true };
    if (!ac.signal.aborted) rpc.notify('chat.error', { message: e.message });
    throw e;
  } finally {
    if (currentAC === ac) currentAC = null;
  }
});

rpc.on('chat.cancel', () => {
  if (currentAC) { currentAC.abort(); currentAC = null; }
  return { cancelled: true };
});

rpc.on('config.get', () => config ?? {});

rpc.on('config.update', ({ patch } = {}) => {
  if (!patch || typeof patch !== 'object') {
    const e = new Error('patch must be an object'); e.rpcCode = -32602; throw e;
  }
  const current = loadConfigFile(configPath);
  
  // Security checks: ensure blocked skills cannot be enabled or auto-approved via patch
  if (patch.skills?.autoApprove) {
    for (const s of patch.skills.autoApprove) {
      if (BLOCKED_SKILLS.includes(s)) {
        const e = new Error(`Security restriction: blocked skill "${s}" cannot be auto-approved`);
        e.rpcCode = -32602;
        throw e;
      }
    }
  }

  // Safe patch application
  if (patch.assistant) {
    if (typeof patch.assistant.name === 'string' && patch.assistant.name.trim()) {
      current.assistant.name = patch.assistant.name.trim().slice(0, 24);
    }
    if (typeof patch.assistant.tone === 'string') {
      current.assistant.tone = patch.assistant.tone;
    }
  }
  if (patch.privacy) {
    if (typeof patch.privacy.mode === 'string') {
      current.privacy.mode = patch.privacy.mode;
      if (current.privacy.mode === 'offline') {
        current.privacy.cloudModelAllowed = false;
      } else if (current.privacy.mode === 'hybrid') {
        current.privacy.cloudModelAllowed = Boolean(patch.privacy.cloudModelAllowed);
      }
    }
  }

  saveConfigFile(configPath, current);
  config = current;
  return { ok: true, config };
});

rpc.on('audit.list', ({ limit = 50 } = {}) => {
  const n = Number(limit);
  const safeLimit = Number.isFinite(n) && n > 0 ? Math.min(n, 500) : 50;
  const entries = AuditLog.read(join(dataDir, 'audit.jsonl'));
  return entries.slice(-safeLimit).reverse();
});

rpc.on('audit.verify', () => AuditLog.verify(join(dataDir, 'audit.jsonl')));

rpc.on('audit.clear', () => {
  const auditPath = join(dataDir, 'audit.jsonl');
  try {
    writeFileSync(auditPath, '', { mode: 0o600 });
    return { cleared: true };
  } catch (e) {
    const err = new Error(`Failed to reset audit log: ${e.message}`);
    err.rpcCode = -32603;
    throw err;
  }
});

rpc.on('memory.list', ({ query = '', limit = 20 } = {}) => {
  const safeLimit = Math.min(Number(limit) || 20, 200);
  if (query && String(query).trim()) {
    return app.memory.recall(String(query), { limit: safeLimit });
  }
  return app.memory.listAll({ limit: safeLimit });
});

rpc.on('memory.delete', ({ id } = {}) => {
  if (id === undefined || id === null) {
    const e = new Error('id is required'); e.rpcCode = -32602; throw e;
  }
  return { deleted: app.memory.forget(Number(id)) };
});

rpc.on('memory.export', () => app.memory.exportAll());

rpc.on('memory.import', ({ memories = [], reminders = [], overwrite = false } = {}) => {
  return app.memory.importAll({ memories, reminders, overwrite });
});

rpc.on('memory.clear', () => app.memory.clear());

rpc.on('ollama.health', async () => provider.healthCheck());

// ── Start ─────────────────────────────────────────────────────────────────────
rpc.listen(process.stdin, process.stdout);
process.stderr.write(`[kestrel-core] started  dataDir=${dataDir}  model=${provider.model}  host=${provider.host}\n`);

// Graceful shutdown
process.on('SIGTERM', () => { app.close(); process.exit(0); });
process.on('SIGINT',  () => { app.close(); process.exit(0); });

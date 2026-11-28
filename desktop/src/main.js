/**
 * Kestrel Desktop App — Main entry point (v0.3.0 redesign)
 *
 * Architecture:
 *  - Single ES module file (Vite bundles it, no build complexity)
 *  - All dynamic HTML goes through esc() / renderText() — no raw innerHTML from data
 *  - RPC layer: real Tauri bridge in production, mock in DEV mode only
 *  - Event dispatcher: singleton, registered once at boot
 *  - Views: rendered on demand into #app, state drives everything
 */

import './style.css';
import { esc, renderText } from './escape.js';

// ── SVG icon helpers (inline, no CDN) ────────────────────────────────────────
const ICONS = {
  kestrel: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 2L4 7v5c0 5 4 9 8 10 4-1 8-5 8-10V7L12 2z"/>
    <path d="M9 12l2 2 4-4" stroke-width="2.5"/>
  </svg>`,
  chat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>`,
  audit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
  </svg>`,
  memory: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
  </svg>`,
  skills: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
  </svg>`,
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
  </svg>`,
  mic: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8"/>
  </svg>`,
  send: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
  </svg>`,
  stop: `<svg viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="6" width="12" height="12" rx="2"/>
  </svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
  </svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
  </svg>`,
  verify: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>`,
  refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
  </svg>`,
  export: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
  </svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>`,
  warning: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>`,
  chevronRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="9 18 15 12 9 6"/>
  </svg>`,
};

function icon(name, cls = '') {
  return `<span class="nav-icon${cls ? ' ' + cls : ''}">${ICONS[name] ?? ''}</span>`;
}

// ── Tauri IPC bridge ──────────────────────────────────────────────────────────
let rpcSend; // (method, params) => Promise<result>
const eventListeners = new Set();
const dispatch = (ev) => { for (const fn of eventListeners) fn(ev); };

async function initRPC() {
  if (typeof window !== 'undefined' && window.__TAURI_INTERNALS__) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const { listen }  = await import('@tauri-apps/api/event');
      rpcSend = async (method, params) => {
        try { return JSON.parse(await invoke('rpc_call', { method, params: JSON.stringify(params ?? {}) })); }
        catch (e) { throw new Error(typeof e === 'string' ? e : (e?.message ?? 'request failed')); }
      };
      await listen('kestrel-event', (e) => dispatch(e.payload));
      return;
    } catch (e) {
      state.fatal = `Could not start the Tauri bridge: ${e?.message ?? e}`;
      return;
    }
  }
  if (import.meta.env.DEV) { state.demo = true; setupMockRPC(); return; }
  state.fatal = 'Kestrel could not connect to its core service. Reinstall the app or check the logs.';
}

// ── Mock RPC (DEV only) ───────────────────────────────────────────────────────
function setupMockRPC() {
  const mockMemories = [
    { id: 1, kind: 'fact',       text: 'DBMS exam is on December 15',                         source: 'user',  created: Date.now() - 86400000 },
    { id: 2, kind: 'preference', text: 'I prefer dark mode and concise answers',              source: 'user',  created: Date.now() - 172800000 },
    { id: 3, kind: 'note',       text: '[DBMS] Normalization — 1NF removes repeating groups', source: 'user',  created: Date.now() - 3600000 },
  ];
  const mockAudit = [
    { seq: 1, ts: new Date(Date.now()-3600000).toISOString(), skill: 'files.search',    decision: { allow: true,  prompted: false }, outcome: { ok: true  }, tainted: false, durationMs: 42 },
    { seq: 2, ts: new Date(Date.now()-3000000).toISOString(), skill: 'memory.remember', decision: { allow: true,  prompted: false }, outcome: { ok: true  }, tainted: false, durationMs: 8  },
    { seq: 3, ts: new Date(Date.now()-2400000).toISOString(), skill: 'files.read_text', decision: { allow: true,  prompted: false }, outcome: { ok: true  }, tainted: true,  durationMs: 15 },
    { seq: 4, ts: new Date(Date.now()-1800000).toISOString(), skill: 'memory.remember', decision: { allow: false, reason: 'untrusted content in context; user declined', prompted: true }, outcome: { ok: false }, tainted: true,  durationMs: 0  },
    { seq: 5, ts: new Date(Date.now()-600000).toISOString(),  skill: 'reminders.add',   decision: { allow: true,  prompted: false }, outcome: { ok: true  }, tainted: false, durationMs: 5  },
  ];

  rpcSend = async (method, params) => {
    await new Promise(r => setTimeout(r, 70));
    switch (method) {
      case 'skills.list': return [
        { name: 'system.info',      tier: 'safe',    pack: 'core',    description: 'OS, CPU, RAM, uptime' },
        { name: 'files.search',     tier: 'safe',    pack: 'core',    description: 'Find files by name or content' },
        { name: 'files.read_text',  tier: 'safe',    pack: 'core',    description: 'Read a text file' },
        { name: 'memory.remember',  tier: 'safe',    pack: 'core',    description: 'Save a fact to local memory' },
        { name: 'memory.recall',    tier: 'safe',    pack: 'core',    description: 'Search local memory' },
        { name: 'reminders.add',    tier: 'safe',    pack: 'core',    description: 'Create a timed reminder' },
        { name: 'reminders.due',    tier: 'safe',    pack: 'core',    description: 'List due reminders' },
        { name: 'apps.launch',      tier: 'ask',     pack: 'apps',    description: 'Launch an application (allow-listed)' },
        { name: 'web.search',       tier: 'safe',    pack: 'web',     description: 'DuckDuckGo search (hybrid mode only)' },
        { name: 'dev.port_lookup',  tier: 'safe',    pack: 'dev',     description: 'Find what process uses a port' },
        { name: 'dev.git_summary',  tier: 'safe',    pack: 'dev',     description: 'Git branch + recent commits' },
        { name: 'dev.explain_error',tier: 'safe',    pack: 'dev',     description: 'Parse error or stack trace' },
        { name: 'study.notes_add',  tier: 'safe',    pack: 'student', description: 'Save a study note' },
        { name: 'study.notes_search',tier:'safe',    pack: 'student', description: 'Search study notes' },
        { name: 'study.deadlines',  tier: 'safe',    pack: 'student', description: 'Track assignment deadlines' },
        { name: 'shell.run',        tier: 'blocked', pack: 'system',  description: 'Run executable — off by default' },
      ];
      case 'chat.send': {
        const steps = [
          { type: 'token', text: 'Let me search ' },
          { type: 'token', text: 'your files for ' },
          { type: 'token', text: 'that...\n\n' },
          { type: 'tool',  name: 'files.search', ok: true },
          { type: 'token', text: 'Found **3 matching files** in your DBMS folder:\n- `DBMS_unit1.pdf`\n- `DBMS_unit2.pdf`\n- `dbms-lab-record.docx`\n\nThe lab record was last modified 3 days ago.' },
          { type: 'final', text: 'Found **3 matching files** in your DBMS folder:\n- `DBMS_unit1.pdf`\n- `DBMS_unit2.pdf`\n- `dbms-lab-record.docx`\n\nThe lab record was last modified 3 days ago.' },
        ];
        let delay = 300;
        for (const s of steps) { setTimeout(() => dispatch(s), delay); delay += s.type === 'token' ? 180 : 420; }
        return { text: 'ok' };
      }
      case 'chat.cancel':     return { cancelled: true };
      case 'chat.reset':      return { ok: true };
      case 'approval.respond':return { ok: true };
      case 'config.get':      return { assistant: { name: 'Nova', tone: 'concise' }, privacy: { mode: 'offline' }, policy: { strictness: 'balanced' }, hardware: { tier: 'standard' }, local: { roots: [] } };
      case 'config.update':   return { ok: true };
      case 'config.setup':    return { ok: true };
      case 'status.get':      return { ollama: { running: true, modelInstalled: true, model: 'llama3.2:3b' }, roots: [] };
      case 'ollama.health':   return { running: true, model: 'llama3.2:3b', modelInstalled: true };
      case 'audit.list':      return mockAudit.slice(0, params?.limit ?? 50);
      case 'audit.verify':    return { valid: true, entries: mockAudit.length, brokenAt: null };
      case 'audit.archive':   return { archivedTo: null };
      case 'memory.list':     return params?.query ? mockMemories.filter(m => m.text.toLowerCase().includes(params.query.toLowerCase())) : mockMemories.slice(0, params?.limit ?? 50);
      case 'memory.delete':   { const i = mockMemories.findIndex(m => m.id === params.id); if (i !== -1) mockMemories.splice(i, 1); return { deleted: i !== -1 }; }
      case 'memory.export':   return mockMemories;
      case 'memory.clear':    return { deleted: mockMemories.splice(0).length };
      case 'roots.list':      return [];
      case 'roots.add':       return { ok: true };
      case 'roots.remove':    return { ok: true };
      default: throw new Error(`Unknown method: ${method}`);
    }
  };
}

// ── State ─────────────────────────────────────────────────────────────────────
const state = {
  view:            'chat',   // 'onboarding' | 'chat' | 'audit' | 'memory' | 'skills' | 'settings'
  messages:        [],
  isThinking:      false,
  auditEntries:    [],
  auditValid:      null,
  memories:        [],
  skills:          [],
  config:          {},
  status:          null,
  pendingApproval: null,
  fatal:           null,
  demo:            false,
  stream:          null,     // { buffer: string, index: number | null }
  sessionTainted:  false,
  onboardingStep:  0,
  onboardingData:  { name: '', tone: 'concise', privacy: 'offline', roots: [] },
  _approvalTimer:  null,
  _approvalStart:  null,
};

const APPROVAL_TIMEOUT_MS = 120_000;

// ── Helpers ───────────────────────────────────────────────────────────────────
function showToast(msg, type = 'ok', ms = 2500) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}

function navTo(view) {
  state.view = view;
  if (view === 'audit')    loadAudit();
  if (view === 'memory')   loadMemory();
  if (view === 'skills')   loadSkills();
  if (view === 'settings') loadConfig();
  render();
}

// ── Root render ───────────────────────────────────────────────────────────────
function render() {
  const app = document.getElementById('app');
  if (!app) return;

  if (state.fatal) {
    app.innerHTML = `<div class="fatal-view"><h2>Kestrel cannot start</h2><p>${esc(state.fatal)}</p></div>`;
    return;
  }

  if (state.view === 'onboarding') {
    app.innerHTML = buildOnboarding();
    bindOnboardingEvents();
    return;
  }

  app.innerHTML = buildShell();
  if (state.demo) showDemoBanner();
  bindEvents();
}

function showDemoBanner() {
  if (document.getElementById('demo-banner')) return;
  const b = document.createElement('div');
  b.id = 'demo-banner';
  b.style.cssText = 'position:fixed;top:0;left:0;right:0;background:#92400e;color:#fef3c7;text-align:center;font-size:11px;padding:4px;z-index:9999;letter-spacing:0.03em';
  b.textContent = 'DEMO MODE — simulated data, not connected to a real assistant';
  document.body.appendChild(b);
}

// ── Shell ─────────────────────────────────────────────────────────────────────
function buildShell() {
  const ollamaOk   = state.status?.ollama?.running;
  const modelOk    = state.status?.ollama?.modelInstalled !== false;
  const modelName  = state.status?.ollama?.model ?? state.config?.assistant?.name ?? 'Kestrel';
  const privMode   = state.config?.privacy?.mode ?? 'offline';

  let statusClass = 'ok';
  let statusText  = `${esc(modelName)} · ${esc(privMode)}`;
  if (state.status && !ollamaOk) { statusClass = 'err'; statusText = 'Ollama not running'; }
  else if (state.status && !modelOk) { statusClass = 'warn'; statusText = 'Model not installed'; }

  return `
    ${buildApprovalOverlay()}
    <div class="titlebar">
      <div class="titlebar-logo">
        <div class="titlebar-logo-mark">${ICONS.kestrel}</div>
        <span>Kestrel</span>
      </div>
      <div class="titlebar-status">
        <div class="status-pill ${statusClass}">
          <span class="status-dot"></span>
          ${esc(statusText)}
        </div>
      </div>
      <div class="titlebar-actions">
        <button class="icon-btn" id="btn-new-chat" title="New conversation (Ctrl+N)">
          ${ICONS.plus}
        </button>
      </div>
    </div>
    <div class="shell">
      ${buildSidebar()}
      <div class="content">
        ${buildView()}
      </div>
    </div>`;
}

// ── Sidebar ───────────────────────────────────────────────────────────────────
function buildSidebar() {
  const ollamaRunning = state.status?.ollama?.running;
  const modelInstalled = state.status?.ollama?.modelInstalled !== false;
  const modelName = state.status?.ollama?.model ?? 'No model';

  const navItem = (view, iconName, label) => `
    <button class="nav-item${state.view === view ? ' active' : ''}" data-view="${view}">
      ${icon(iconName)}
      <span>${label}</span>
    </button>`;

  return `
    <div class="sidebar">
      <nav class="sidebar-nav">
        <div class="nav-section">
          <div class="nav-section-label">Assistant</div>
          ${navItem('chat',     'chat',     'Chat')}
        </div>
        <div class="nav-section">
          <div class="nav-section-label">Evidence</div>
          ${navItem('audit',    'audit',    'Audit Log')}
          ${navItem('memory',   'memory',   'Memory')}
        </div>
        <div class="nav-section">
          <div class="nav-section-label">Configure</div>
          ${navItem('skills',   'skills',   'Skills')}
          ${navItem('settings', 'settings', 'Settings')}
        </div>
      </nav>
      <div class="sidebar-footer">
        <div class="sidebar-model-info" title="${ollamaRunning ? esc(modelName) : 'Ollama is not running'}">
          <span class="dot ${ollamaRunning && modelInstalled ? 'ok' : 'fail'}"></span>
          <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
            ${ollamaRunning && modelInstalled ? esc(modelName) : (ollamaRunning ? 'Model missing' : 'Ollama offline')}
          </span>
        </div>
        <button class="voice-btn" disabled title="Voice input is on the roadmap">
          ${ICONS.mic}
          <span>Voice input</span>
        </button>
      </div>
    </div>`;
}

// ── View router ───────────────────────────────────────────────────────────────
function buildView() {
  switch (state.view) {
    case 'chat':     return buildChatView();
    case 'audit':    return buildAuditView();
    case 'memory':   return buildMemoryView();
    case 'skills':   return buildSkillsView();
    case 'settings': return buildSettingsView();
    default:         return buildChatView();
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// CHAT VIEW
// ═══════════════════════════════════════════════════════════════════════════════
function buildChatView() {
  const name = esc(state.config?.assistant?.name ?? 'Kestrel');
  const privMode = state.config?.privacy?.mode ?? 'offline';

  const taintBanner = state.sessionTainted
    ? `<div class="taint-session-banner">${ICONS.warning} Untrusted content was read in this session — risky actions will request approval</div>` : '';

  const content = state.messages.length === 0 ? buildEmptyState(name) : buildMessages();

  const thinkingEl = state.isThinking ? `
    <div class="message animate-in">
      <div class="message-avatar">${ICONS.kestrel}</div>
      <div class="message-body">
        <div class="thinking">
          <div class="thinking-dots">
            <div class="thinking-dot"></div>
            <div class="thinking-dot"></div>
            <div class="thinking-dot"></div>
          </div>
          <span>thinking…</span>
        </div>
      </div>
    </div>` : '';

  const disabled = state.isThinking ? 'disabled' : '';
  const sendBtn = state.isThinking
    ? `<button class="send-btn stop" id="btn-cancel" title="Stop">${ICONS.stop}</button>`
    : `<button class="send-btn" id="btn-send" ${disabled}>${ICONS.send}</button>`;

  return `
    <div class="chat-view">
      ${taintBanner}
      <div class="messages" id="messages-list">
        ${content}
        ${thinkingEl}
      </div>
      <div class="composer">
        <div class="composer-row">
          <div class="composer-wrap">
            <textarea class="chat-input" id="chat-input" rows="1"
              placeholder="Message ${name}… (Shift+Enter for new line)"
              ${disabled}></textarea>
          </div>
          ${sendBtn}
        </div>
        <div class="composer-footer">
          <div class="composer-hint">
            <span class="privacy-indicator">
              ${ICONS.lock}
              ${privMode === 'offline' ? 'Local model · nothing sent to cloud' : 'Hybrid mode · web skills may contact external servers'}
            </span>
            · <a href="#" id="link-audit" style="color:var(--color-accent)">view audit log</a>
          </div>
          ${state.messages.length > 0
            ? `<button class="icon-btn" id="btn-clear-chat" title="Clear conversation">Clear</button>` : ''}
        </div>
      </div>
    </div>`;
}

function buildEmptyState(name) {
  const suggestions = [
    'Find my DBMS notes',
    "What's on port 3000?",
    'Remind me to submit lab at 5 PM',
    'Summarize recent git commits',
    'Search my project for TODO comments',
    'What processes are using the most CPU?',
  ];
  return `
    <div class="chat-empty animate-in">
      <div class="chat-empty-logo">${ICONS.kestrel}</div>
      <div class="chat-empty-title">Ask ${name} anything</div>
      <div class="chat-empty-sub">Search files, check reminders, explain errors, recall notes — all on your device.</div>
      <div class="suggestions">
        ${suggestions.map(s => `<button class="suggest-btn" data-text="${esc(s)}">${esc(s)}</button>`).join('')}
      </div>
    </div>`;
}

function buildMessages() {
  return state.messages.map(buildMessage).join('');
}

function buildMessage(msg) {
  const isUser = msg.role === 'user';
  const time = new Date(msg.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const taintMeta = msg.tainted ? ` · <span style="color:var(--color-warning)">⚠ tainted session</span>` : '';

  if (msg.type === 'tool') {
    const statusClass = msg.ok ? 'ok' : 'fail';
    const statusIcon  = msg.ok ? '✔' : '✖';
    let content = `
      <div class="tool-activity animate-in">
        <div class="tool-pill ${statusClass}">
          <span class="tool-pill-icon">${statusIcon}</span>
          ${esc(msg.name)}
        </div>
        ${msg.error ? `<div class="tool-error">${esc(msg.error)}</div>` : ''}
        ${msg.evidence?.length ? `<div class="evidence-chips">${msg.evidence.map(e =>
          `<span class="evidence-chip">📎 ${esc(String(e.ref ?? e.type).split(/[/\\]/).at(-1))}</span>`
        ).join('')}</div>` : ''}
        ${msg.limits?.length ? `<div class="limits-line">⚠ ${esc(msg.limits.join(' · '))}</div>` : ''}
      </div>`;
    return `
      <div class="message assistant animate-in">
        <div class="message-avatar">${ICONS.kestrel}</div>
        <div class="message-body">${content}<div class="message-meta">${esc(time)}${taintMeta}</div></div>
      </div>`;
  }

  const text = renderText(msg.text ?? '');
  const evidence = msg.evidence?.length
    ? `<div class="evidence-chips">${msg.evidence.map(e =>
        `<span class="evidence-chip">📎 ${esc(String(e.ref ?? e.type).split(/[/\\]/).at(-1))}</span>`
      ).join('')}</div>` : '';

  return `
    <div class="message ${isUser ? 'user' : 'assistant'} animate-in">
      <div class="message-avatar">${isUser ? '👤' : ICONS.kestrel}</div>
      <div class="message-body">
        <div class="message-bubble">${text}</div>
        ${evidence}
        <div class="message-meta">${esc(time)}${taintMeta}</div>
      </div>
    </div>`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// AUDIT VIEW
// ═══════════════════════════════════════════════════════════════════════════════
function buildAuditView() {
  const verifyBanner = state.auditValid === null ? '' :
    `<div class="verify-banner ${state.auditValid ? 'verify-ok' : 'verify-fail'}">
      ${state.auditValid
        ? `${ICONS.verify} Chain intact — audit log has not been tampered with`
        : `${ICONS.warning} TAMPERED — the audit chain is broken!`}
    </div>`;

  const entries = state.auditEntries.map(e => {
    const t = new Date(e.ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    const allow    = e.decision?.allow;
    const prompted = e.decision?.prompted;
    const tier     = allow ? (prompted ? 'ask' : 'safe') : 'blocked';
    const label    = allow ? (prompted ? 'approved' : 'auto') : 'denied';
    const expanded = JSON.stringify({ seq: e.seq, skill: e.skill, args: e.args, decision: e.decision, outcome: e.outcome, tainted: e.tainted, durationMs: e.durationMs }, null, 2);
    return `
      <div class="audit-entry expandable" data-seq="${esc(String(e.seq))}">
        <div class="audit-seq">#${esc(String(e.seq))}</div>
        <div>
          <div class="audit-skill">${esc(e.skill ?? e.attempted ?? e.type ?? '—')}</div>
          <div class="audit-meta">${esc(t)}${e.decision?.reason ? ` · ${esc(e.decision.reason)}` : ''}</div>
        </div>
        <div class="audit-outcome">
          <span class="badge badge-${tier}">${esc(label)}</span>
          <div style="font-size:var(--text-xs);color:var(--color-text-disabled);margin-top:3px">${esc(String(e.durationMs ?? 0))}ms</div>
        </div>
      </div>
      <div class="audit-entry-expanded"><pre>${esc(expanded)}</pre></div>`;
  }).join('');

  return `
    <div class="audit-view">
      <div class="view-header">
        <div class="view-title">
          <span class="view-title-icon">${ICONS.audit}</span>
          Audit Log
          <span class="view-title-count">${esc(String(state.auditEntries.length))}</span>
        </div>
        <div class="view-actions">
          <button class="icon-btn" id="btn-verify-audit" title="Verify chain integrity">${ICONS.verify} Verify</button>
          <button class="icon-btn" id="btn-refresh-audit" title="Refresh">${ICONS.refresh}</button>
        </div>
      </div>
      ${verifyBanner}
      <div class="audit-list">
        ${entries || '<div class="empty-state">No audit entries yet.</div>'}
      </div>
    </div>`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MEMORY VIEW
// ═══════════════════════════════════════════════════════════════════════════════
function buildMemoryView() {
  const kindIcon = { fact: '💡', preference: '♥', note: '📝' };
  const cards = state.memories.map(m => {
    const isTainted = typeof m.source === 'string' && m.source.startsWith('session-tainted');
    return `
      <div class="memory-card${isTainted ? ' tainted' : ''} animate-in" data-id="${esc(String(m.id))}">
        <div class="memory-kind-icon">${kindIcon[m.kind] ?? '🧠'}</div>
        <div class="memory-body">
          <div class="memory-text">${esc(m.text)}</div>
          <div class="memory-meta">
            <span class="badge badge-muted">${esc(m.kind)}</span>
            <span class="${isTainted ? 'memory-source-tainted' : ''}">${esc(m.source)}</span>
            <span>${new Date(m.created).toLocaleDateString()}</span>
          </div>
        </div>
        <button class="memory-del-btn" data-del-id="${esc(String(m.id))}" title="Forget this memory">${ICONS.trash}</button>
      </div>`;
  }).join('');

  return `
    <div class="memory-view">
      <div class="view-header">
        <div class="view-title">
          <span class="view-title-icon">${ICONS.memory}</span>
          Memory
          <span class="view-title-count">${esc(String(state.memories.length))}</span>
        </div>
        <div class="view-actions">
          <button class="icon-btn" id="btn-export-memory" title="Export all memories">${ICONS.export} Export</button>
          <button class="icon-btn" id="btn-refresh-memory" title="Refresh">${ICONS.refresh}</button>
        </div>
      </div>
      <div class="memory-search-bar">
        <input id="memory-search" type="text" class="memory-search-input"
          placeholder="Search memories…" autocomplete="off" />
      </div>
      <div class="memory-grid" id="memory-grid">
        ${cards || '<div class="empty-state">No memories stored yet.</div>'}
      </div>
    </div>`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// SKILLS VIEW
// ═══════════════════════════════════════════════════════════════════════════════
function buildSkillsView() {
  const packs = [...new Set(state.skills.map(s => s.pack))];
  const sections = packs.map(pack => {
    const rows = state.skills.filter(s => s.pack === pack).map(s => {
      const tierMap = { safe: 'badge-safe', ask: 'badge-ask', blocked: 'badge-blocked' };
      return `
        <div class="skill-entry">
          <div>
            <div class="skill-name">${esc(s.name)}</div>
            <div class="skill-desc">${esc(s.description)}</div>
          </div>
          <span class="badge ${tierMap[s.tier] ?? 'badge-muted'}">${esc(s.tier)}</span>
        </div>`;
    }).join('');
    return `<div class="skills-pack-header">${esc(pack)}</div>${rows}`;
  }).join('');

  return `
    <div class="skills-view">
      <div class="view-header">
        <div class="view-title">
          <span class="view-title-icon">${ICONS.skills}</span>
          Skills
          <span class="view-title-count">${esc(String(state.skills.length))}</span>
        </div>
      </div>
      <div class="skills-list">${sections || '<div class="empty-state">No skills loaded.</div>'}</div>
      <div class="skills-legend">
        <span class="skills-legend-label">Tier:</span>
        <span class="badge badge-safe">safe — runs automatically</span>
        <span class="badge badge-ask">ask — requires your approval</span>
        <span class="badge badge-blocked">blocked — disabled</span>
      </div>
    </div>`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// SETTINGS VIEW
// ═══════════════════════════════════════════════════════════════════════════════
function buildSettingsView() {
  const cfg = state.config;
  const roots = cfg?.local?.roots ?? [];

  return `
    <div class="settings-view">
      <div class="view-header">
        <div class="view-title">
          <span class="view-title-icon">${ICONS.settings}</span>
          Settings
        </div>
        <div class="view-actions">
          <button class="btn btn-primary" id="btn-save-settings" style="flex:0">Save changes</button>
        </div>
      </div>
      <div class="settings-body">

        <div class="setting-group">
          <div class="setting-group-title">Assistant</div>
          <div class="setting-row">
            <div><div class="setting-label">Name</div><div class="setting-desc">Your assistant's display name</div></div>
            <div class="setting-control">
              <input id="set-name" type="text" class="ctrl-input" value="${esc(cfg?.assistant?.name ?? '')}" maxlength="24" placeholder="e.g. Nova" />
            </div>
          </div>
          <div class="setting-row">
            <div><div class="setting-label">Tone</div><div class="setting-desc">Communication style</div></div>
            <div class="setting-control">
              <select id="set-tone" class="ctrl-select">
                ${['concise','friendly','formal'].map(t =>
                  `<option value="${t}"${cfg?.assistant?.tone === t ? ' selected' : ''}>${t}</option>`
                ).join('')}
              </select>
            </div>
          </div>
        </div>

        <div class="setting-group">
          <div class="setting-group-title">Privacy</div>
          <div class="setting-row">
            <div>
              <div class="setting-label">Mode</div>
              <div class="setting-desc">offline: blocks network skills (web search). hybrid: allows them. Local model is used in both modes.</div>
            </div>
            <div class="setting-control">
              <select id="set-privacy" class="ctrl-select">
                ${['offline','hybrid'].map(p =>
                  `<option value="${p}"${cfg?.privacy?.mode === p ? ' selected' : ''}>${p}</option>`
                ).join('')}
              </select>
            </div>
          </div>
        </div>

        <div class="setting-group">
          <div class="setting-group-title">Approvals</div>
          <div class="setting-row">
            <div>
              <div class="setting-label">Strictness</div>
              <div class="setting-desc">cautious: ask for anything with side effects. balanced: default. relaxed: allow low-risk actions in a clean session. File changes always ask.</div>
            </div>
            <div class="setting-control">
              <select id="set-strictness" class="ctrl-select">
                ${['cautious','balanced','relaxed'].map(x =>
                  `<option value="${x}"${cfg?.policy?.strictness === x ? ' selected' : ''}>${x}</option>`
                ).join('')}
              </select>
            </div>
          </div>
        </div>

        <div class="setting-group">
          <div class="setting-group-title">Allowed folders</div>
          ${roots.map(r => `
            <div class="path-row">
              <span class="path-text">${esc(r)}</span>
              <button class="icon-btn danger" data-remove-root="${esc(r)}">Remove</button>
            </div>`).join('') || `<div class="setting-row"><div class="setting-desc">No folders allowed yet. The assistant can only access files in folders you add here.</div></div>`}
          <div class="setting-row">
            <div class="setting-desc">The assistant can only read or write files inside these folders. Credentials and its own data are always excluded.</div>
            <div class="setting-control">
              <button class="btn btn-secondary" id="btn-add-root">${ICONS.plus} Add folder</button>
            </div>
          </div>
        </div>

        <div class="setting-group">
          <div class="setting-group-title">Model &amp; runtime</div>
          <div class="setting-row">
            <div><div class="setting-label">Ollama</div><div class="setting-desc">Local model runtime</div></div>
            <span class="badge ${state.status?.ollama?.running ? 'badge-safe' : 'badge-blocked'}">
              ${state.status?.ollama?.running ? 'running' : 'not running'}
            </span>
          </div>
          <div class="setting-row">
            <div><div class="setting-label">Model</div><div class="setting-desc">Currently loaded model</div></div>
            <span class="badge badge-info">${esc(state.status?.ollama?.model ?? 'unknown')}</span>
          </div>
          <div class="setting-row">
            <div><div class="setting-label">Hardware tier</div><div class="setting-desc">Auto-detected from RAM/GPU</div></div>
            <span class="badge badge-muted">${esc(cfg?.hardware?.tier ?? 'standard')}</span>
          </div>
        </div>

        <div class="setting-group danger">
          <div class="setting-group-title">Danger zone</div>
          <div class="setting-row">
            <div><div class="setting-label">Clear all memory</div><div class="setting-desc">Permanently delete all stored facts and notes</div></div>
            <button class="icon-btn danger" id="btn-clear-memory">${ICONS.trash} Delete</button>
          </div>
          <div class="setting-row">
            <div><div class="setting-label">Archive audit log</div><div class="setting-desc">Move the current log aside (kept on disk) and start a new chain</div></div>
            <button class="icon-btn danger" id="btn-reset-audit">Archive</button>
          </div>
        </div>

      </div>
    </div>`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// APPROVAL OVERLAY
// ═══════════════════════════════════════════════════════════════════════════════
function buildApprovalOverlay() {
  if (!state.pendingApproval) return '';
  const { skill, args, reason, tainted, tier } = state.pendingApproval;
  const argsStr = (() => { try { return JSON.stringify(args, null, 2); } catch { return String(args); } })();
  const tierMap = { safe: 'badge-safe', ask: 'badge-ask', blocked: 'badge-blocked' };
  const elapsed = state._approvalStart ? (Date.now() - state._approvalStart) : 0;
  const pct = Math.max(0, Math.min(100, 100 - (elapsed / APPROVAL_TIMEOUT_MS) * 100));

  return `
    <div class="overlay" id="approval-overlay">
      <div class="approval-dialog slide-up">
        <div class="approval-header">
          <div class="approval-icon-wrap${tainted ? ' tainted' : ''}">
            ${tainted ? ICONS.warning : ICONS.lock}
          </div>
          <div>
            <div class="approval-title">Approval required</div>
            <div class="approval-reason">${esc(reason)}</div>
          </div>
        </div>

        ${tainted ? `
          <div class="approval-taint-banner">
            ${ICONS.warning}
            <span>Untrusted content was read in this session. Review the arguments carefully before approving.</span>
          </div>` : ''}

        <div class="approval-detail">
          <div class="approval-detail-row">
            <div class="approval-detail-key">Skill</div>
            <div class="approval-detail-val">
              ${esc(skill)}
              ${tier ? `<div class="approval-tier-badge badge ${tierMap[tier] ?? 'badge-muted'}">${esc(tier)}</div>` : ''}
            </div>
          </div>
          <div class="approval-detail-row">
            <div class="approval-detail-key">Arguments</div>
            <div class="approval-detail-val"><pre>${esc(argsStr)}</pre></div>
          </div>
        </div>

        <div class="approval-timeout">
          <span>Auto-denies in ${Math.ceil((APPROVAL_TIMEOUT_MS - elapsed) / 1000)}s</span>
          <div class="approval-timeout-bar">
            <div class="approval-timeout-fill" id="approval-timeout-fill" style="width:${pct}%"></div>
          </div>
        </div>

        <div class="approval-actions">
          <button class="btn-approve" id="btn-approve">${ICONS.chevronRight} Allow</button>
          <button class="btn-deny"    id="btn-deny" autofocus>${ICONS.stop} Deny</button>
        </div>
      </div>
    </div>`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// ONBOARDING VIEW
// ═══════════════════════════════════════════════════════════════════════════════
const ONBOARDING_STEPS = ['Welcome', 'Privacy', 'Assistant', 'Folders', 'Check'];

function buildOnboarding() {
  const step = state.onboardingStep;
  const data = state.onboardingData;

  const dots = ONBOARDING_STEPS.map((_, i) =>
    `<div class="onboarding-step-dot${i === step ? ' active' : i < step ? ' done' : ''}"></div>`
  ).join('');

  let stepContent = '';
  switch (step) {
    case 0: stepContent = `
      <div class="onboarding-logo"><div class="onboarding-logo-mark">${ICONS.kestrel}</div></div>
      <div class="onboarding-title">Welcome to Kestrel</div>
      <div class="onboarding-sub">An intelligent personal assistant that works on your computer, remembers what matters, and asks before it acts.</div>
      <div class="onboarding-form">
        <div style="display:flex;flex-direction:column;gap:var(--space-2);padding:var(--space-4);background:var(--color-bg-elevated);border:1px solid var(--color-border);border-radius:var(--radius-sm)">
          <div style="display:flex;gap:var(--space-2);font-size:var(--text-sm)"><span>🔒</span> Local language model — nothing leaves your computer by default</div>
          <div style="display:flex;gap:var(--space-2);font-size:var(--text-sm)"><span>🧠</span> Remembers facts, notes, and preferences between sessions</div>
          <div style="display:flex;gap:var(--space-2);font-size:var(--text-sm)"><span>🛡️</span> Asks before performing any action with side effects</div>
          <div style="display:flex;gap:var(--space-2);font-size:var(--text-sm)"><span>📋</span> Every action recorded in a tamper-evident audit log</div>
        </div>
      </div>`; break;

    case 1: stepContent = `
      <div class="onboarding-title">Privacy mode</div>
      <div class="onboarding-sub">Choose how Kestrel connects to the internet.</div>
      <div class="onboarding-form">
        <div class="form-field">
          <label class="form-label">Mode</label>
          <select id="onb-privacy" class="form-select">
            <option value="offline"${data.privacy === 'offline' ? ' selected' : ''}>Offline — nothing leaves your device (recommended)</option>
            <option value="hybrid"${data.privacy === 'hybrid'  ? ' selected' : ''}>Hybrid — web search and other network skills enabled</option>
          </select>
        </div>
        <div style="padding:var(--space-3);background:var(--color-accent-muted);border:1px solid var(--color-accent-border);border-radius:var(--radius-sm);font-size:var(--text-xs);color:var(--color-text-secondary)">
          Your AI model always runs locally. This setting only controls whether skills that use the network (like web search) are allowed.
        </div>
      </div>`; break;

    case 2: stepContent = `
      <div class="onboarding-title">Name your assistant</div>
      <div class="onboarding-sub">Give your assistant a name and choose a communication style.</div>
      <div class="onboarding-form">
        <div class="form-field">
          <label class="form-label">Assistant name</label>
          <input id="onb-name" type="text" class="form-input" value="${esc(data.name)}" placeholder="e.g. Nova, Aria, Kai…" maxlength="24" />
        </div>
        <div class="form-field">
          <label class="form-label">Tone</label>
          <select id="onb-tone" class="form-select">
            <option value="concise"${data.tone === 'concise'  ? ' selected' : ''}>Concise — short, direct answers</option>
            <option value="friendly"${data.tone === 'friendly'? ' selected' : ''}>Friendly — warm and conversational</option>
            <option value="formal"${data.tone === 'formal'   ? ' selected' : ''}>Formal — professional language</option>
          </select>
        </div>
      </div>`; break;

    case 3: stepContent = `
      <div class="onboarding-title">Allowed folders</div>
      <div class="onboarding-sub">The assistant can only read and write files inside folders you add here. You can change this later in Settings.</div>
      <div class="onboarding-form">
        <div style="display:flex;gap:var(--space-2)">
          <input id="onb-root-input" type="text" class="form-input" style="flex:1" placeholder="Full path, e.g. C:\\Users\\you\\Projects" />
          <button class="btn btn-secondary" id="onb-root-add" style="flex:0;white-space:nowrap">${ICONS.plus} Add</button>
        </div>
        <div class="root-list" id="onb-root-list">
          ${data.roots.map(r => `
            <div class="root-item">
              <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r)}</span>
              <button class="root-item-remove" data-remove-root="${esc(r)}">✕</button>
            </div>`).join('') || '<div style="font-size:var(--text-xs);color:var(--color-text-disabled)">No folders added. The assistant will have no file access.</div>'}
        </div>
      </div>`; break;

    case 4: stepContent = `
      <div class="onboarding-title">Checking your setup</div>
      <div class="onboarding-sub">Kestrel needs Ollama running locally with a model installed.</div>
      <div class="onboarding-form">
        <div id="onb-check-result" class="onboarding-check-result warn">
          ${ICONS.refresh} Checking Ollama…
        </div>
        <div style="font-size:var(--text-xs);color:var(--color-text-muted);margin-top:var(--space-2)">
          If Ollama is not running, start it with <code style="font-family:var(--font-mono)">ollama serve</code> and then pull a model:<br/>
          <code style="font-family:var(--font-mono)">ollama pull llama3.2:3b</code>
        </div>
      </div>`; break;
  }

  const isFirst = step === 0;
  const isLast  = step === ONBOARDING_STEPS.length - 1;

  return `
    <div class="onboarding-view">
      <div class="onboarding-card">
        <div class="onboarding-step-indicator">${dots}</div>
        ${stepContent}
        <div class="onboarding-actions">
          ${!isFirst ? `<button class="btn btn-secondary" id="onb-back">Back</button>` : ''}
          ${!isLast
            ? `<button class="btn btn-primary" id="onb-next">Continue</button>`
            : `<button class="btn btn-primary" id="onb-finish" disabled>Finishing…</button>`}
        </div>
      </div>
    </div>`;
}

// ── Onboarding event binding ──────────────────────────────────────────────────
function bindOnboardingEvents() {
  document.getElementById('onb-back')?.addEventListener('click', () => {
    state.onboardingStep = Math.max(0, state.onboardingStep - 1);
    render();
  });

  document.getElementById('onb-next')?.addEventListener('click', () => {
    captureOnboardingStep();
    state.onboardingStep++;
    render();
    if (state.onboardingStep === ONBOARDING_STEPS.length - 1) runOnboardingCheck();
  });

  document.getElementById('onb-finish')?.addEventListener('click', finishOnboarding);

  // Folder management on step 3
  document.getElementById('onb-root-add')?.addEventListener('click', () => {
    const input = document.getElementById('onb-root-input');
    const val = input?.value?.trim();
    if (!val) return;
    if (!state.onboardingData.roots.includes(val)) state.onboardingData.roots.push(val);
    input.value = '';
    renderOnboardingRootList();
  });

  document.getElementById('onb-root-input')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); document.getElementById('onb-root-add')?.click(); }
  });

  bindOnboardingRootRemoves();
}

function bindOnboardingRootRemoves() {
  document.querySelectorAll('[data-remove-root]').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = btn.dataset.removeRoot;
      state.onboardingData.roots = state.onboardingData.roots.filter(r => r !== p);
      renderOnboardingRootList();
    });
  });
}

function renderOnboardingRootList() {
  const list = document.getElementById('onb-root-list');
  if (!list) return;
  const roots = state.onboardingData.roots;
  list.innerHTML = roots.length
    ? roots.map(r => `
        <div class="root-item">
          <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r)}</span>
          <button class="root-item-remove" data-remove-root="${esc(r)}">✕</button>
        </div>`).join('')
    : '<div style="font-size:var(--text-xs);color:var(--color-text-disabled)">No folders added.</div>';
  bindOnboardingRootRemoves();
}

function captureOnboardingStep() {
  const step = state.onboardingStep;
  if (step === 1) { const el = document.getElementById('onb-privacy'); if (el) state.onboardingData.privacy = el.value; }
  if (step === 2) {
    const n = document.getElementById('onb-name'); const t = document.getElementById('onb-tone');
    if (n) state.onboardingData.name = n.value.trim();
    if (t) state.onboardingData.tone = t.value;
  }
}

async function runOnboardingCheck() {
  const resultEl = document.getElementById('onb-check-result');
  const finishBtn = document.getElementById('onb-finish');
  try {
    const r = await rpcSend('ollama.health', {});
    if (r?.running && r?.modelInstalled !== false) {
      if (resultEl) { resultEl.className = 'onboarding-check-result ok'; resultEl.innerHTML = `${ICONS.verify} Ollama is running · model: ${esc(r.model ?? 'ready')}`; }
      if (finishBtn) { finishBtn.disabled = false; finishBtn.textContent = 'Start using Kestrel'; }
    } else {
      const msg = !r?.running ? 'Ollama is not running. Start it with: ollama serve' : 'No model installed. Run: ollama pull llama3.2:3b';
      if (resultEl) { resultEl.className = 'onboarding-check-result warn'; resultEl.innerHTML = `${ICONS.warning} ${esc(msg)}`; }
      if (finishBtn) { finishBtn.disabled = false; finishBtn.textContent = 'Continue anyway'; }
    }
  } catch {
    if (resultEl) { resultEl.className = 'onboarding-check-result fail'; resultEl.innerHTML = `${ICONS.warning} Could not reach the service. Make sure Ollama is installed.`; }
    if (finishBtn) { finishBtn.disabled = false; finishBtn.textContent = 'Continue anyway'; }
  }
}

async function finishOnboarding() {
  captureOnboardingStep();
  const d = state.onboardingData;
  try {
    await rpcSend('config.setup', {
      assistant: { name: d.name || 'Kestrel', tone: d.tone },
      privacy:   { mode: d.privacy },
    });
    for (const r of d.roots) { await rpcSend('roots.add', { path: r }).catch(() => {}); }
  } catch { /* non-fatal — user can fix in settings */ }
  await loadConfig();
  state.view = 'chat';
  render();
}

// ═══════════════════════════════════════════════════════════════════════════════
// EVENT BINDING
// ═══════════════════════════════════════════════════════════════════════════════
function bindEvents() {
  // Sidebar navigation
  document.querySelectorAll('[data-view]').forEach(btn => {
    btn.addEventListener('click', () => navTo(btn.dataset.view));
  });

  // New chat
  document.getElementById('btn-new-chat')?.addEventListener('click', async () => {
    await rpcSend('chat.reset', {}).catch(() => {});
    state.messages = []; state.isThinking = false; state.stream = null; state.sessionTainted = false;
    render();
  });

  // Chat input
  const chatInput = document.getElementById('chat-input');
  if (chatInput) {
    chatInput.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
    });
    chatInput.addEventListener('input', () => {
      chatInput.style.height = 'auto';
      chatInput.style.height = Math.min(chatInput.scrollHeight, 160) + 'px';
    });
    // Autofocus
    chatInput.focus();
  }

  document.getElementById('btn-send')?.addEventListener('click', sendMessage);
  document.getElementById('btn-cancel')?.addEventListener('click', cancelChat);
  document.getElementById('btn-clear-chat')?.addEventListener('click', async () => {
    if (!confirm('Clear this conversation?')) return;
    await rpcSend('chat.reset', {}).catch(() => {});
    state.messages = []; state.sessionTainted = false; render();
  });
  document.getElementById('link-audit')?.addEventListener('click', e => {
    e.preventDefault(); navTo('audit');
  });

  // Suggestion buttons
  document.querySelectorAll('.suggest-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById('chat-input');
      if (inp) { inp.value = btn.dataset.text; inp.focus(); sendMessage(); }
    });
  });

  // Audit
  document.getElementById('btn-verify-audit')?.addEventListener('click', async () => {
    try { const r = await rpcSend('audit.verify', {}); state.auditValid = r.valid; render(); }
    catch (e) { showToast(`Verify failed: ${e.message}`, 'fail'); }
  });
  document.getElementById('btn-refresh-audit')?.addEventListener('click', () => loadAudit().then(render));

  // Audit expand/collapse
  document.querySelectorAll('.audit-entry.expandable').forEach(entry => {
    entry.addEventListener('click', () => {
      entry.classList.toggle('open');
      const next = entry.nextElementSibling;
      if (next?.classList.contains('audit-entry-expanded')) {
        next.style.display = entry.classList.contains('open') ? 'block' : 'none';
      }
    });
  });

  // Memory
  document.getElementById('btn-refresh-memory')?.addEventListener('click', () => loadMemory().then(render));
  document.getElementById('btn-export-memory')?.addEventListener('click', exportMemory);
  let memSearchTimer;
  document.getElementById('memory-search')?.addEventListener('input', e => {
    clearTimeout(memSearchTimer);
    memSearchTimer = setTimeout(async () => {
      const q = e.target.value.trim();
      state.memories = await rpcSend('memory.list', q.length >= 2 ? { query: q, limit: 20 } : { limit: 50 });
      renderMemoryGrid();
    }, 250);
  });
  document.querySelectorAll('[data-del-id]').forEach(btn => {
    btn.addEventListener('click', () => deleteMemory(Number(btn.dataset.delId)));
  });

  // Settings
  document.getElementById('btn-save-settings')?.addEventListener('click', saveSettings);
  document.getElementById('btn-add-root')?.addEventListener('click', async () => {
    const p = prompt('Full path of the folder to allow (e.g. C:\\Users\\you\\Projects)');
    if (!p) return;
    try { await rpcSend('roots.add', { path: p.trim() }); await loadConfig(); render(); }
    catch (e) { showToast(e.message, 'fail'); }
  });
  document.querySelectorAll('[data-remove-root]').forEach(btn => {
    btn.addEventListener('click', async () => {
      await rpcSend('roots.remove', { path: btn.dataset.removeRoot }).catch(() => {});
      await loadConfig(); render();
    });
  });
  document.getElementById('btn-clear-memory')?.addEventListener('click', async () => {
    const ans = prompt('Type DELETE to confirm clearing all memories:');
    if (ans !== 'DELETE') return;
    await rpcSend('memory.clear', { confirm: true }).catch(() => {});
    state.memories = []; render(); showToast('All memories cleared', 'ok');
  });
  document.getElementById('btn-reset-audit')?.addEventListener('click', async () => {
    if (!confirm('Archive the audit log? The old file is kept on disk and a new chain starts.')) return;
    const r = await rpcSend('audit.archive', {}).catch(() => ({}));
    showToast(r?.archivedTo ? `Archived to ${r.archivedTo}` : 'Nothing to archive.', 'info');
    state.auditEntries = []; render();
  });

  // Approval
  document.getElementById('btn-approve')?.addEventListener('click', () => resolveApproval(true));
  document.getElementById('btn-deny')?.addEventListener('click',    () => resolveApproval(false));

  // Keyboard: Escape closes approval (= deny)
  document.addEventListener('keydown', handleKeyDown, { once: true });
}

function handleKeyDown(e) {
  if (e.key === 'Escape' && state.pendingApproval) { e.preventDefault(); resolveApproval(false); }
  if ((e.ctrlKey || e.metaKey) && e.key === 'n') { e.preventDefault(); document.getElementById('btn-new-chat')?.click(); }
}

// ═══════════════════════════════════════════════════════════════════════════════
// ACTIONS
// ═══════════════════════════════════════════════════════════════════════════════
async function sendMessage() {
  const input = document.getElementById('chat-input');
  const text = input?.value?.trim();
  if (!text || state.isThinking) return;
  input.value = '';
  input.style.height = 'auto';

  state.messages.push({ role: 'user', text, ts: Date.now() });
  state.isThinking = true;
  state.stream = null;
  render();
  scrollToBottom();

  try {
    const r = await rpcSend('chat.send', { message: text });
    if (r?.cancelled) { state.isThinking = false; state.stream = null; render(); }
  } catch (e) {
    state.isThinking = false; state.stream = null;
    state.messages.push({ role: 'assistant', text: `Error: ${esc(e.message)}`, ts: Date.now() });
    render();
  }
}

// Global event handler (registered once at boot — never re-registered per message)
function handleEvent(ev) {
  switch (ev.type) {
    case 'token': {
      if (!state.stream) state.stream = { buffer: '', index: null };
      state.stream.buffer += ev.text ?? '';
      if (state.stream.index === null) {
        state.stream.index = state.messages.length;
        state.messages.push({ role: 'assistant', text: state.stream.buffer, ts: Date.now() });
        render();
      } else {
        state.messages[state.stream.index].text = state.stream.buffer;
        // Surgical DOM update — avoids full re-render on every token
        const bubbles = document.querySelectorAll('#messages-list .message.assistant .message-bubble');
        const last = bubbles[bubbles.length - 1];
        if (last) { last.innerHTML = renderText(state.stream.buffer); }
        else { render(); }
      }
      scrollToBottom();
      break;
    }
    case 'tool': {
      state.stream = null;
      state.messages.push({ role: 'assistant', type: 'tool', name: ev.name, ok: ev.ok, error: ev.error, evidence: ev.evidence, limits: ev.limits, tainted: ev.tainted, ts: Date.now() });
      render(); scrollToBottom();
      break;
    }
    case 'final': {
      state.isThinking = false;
      const idx = state.stream?.index;
      if (idx !== null && idx !== undefined) {
        state.messages[idx].text = ev.text || state.messages[idx].text;
      } else if (ev.text) {
        state.messages.push({ role: 'assistant', text: ev.text, ts: Date.now() });
      }
      if (ev.tainted) {
        state.sessionTainted = true;
        state.messages.push({ role: 'assistant', type: 'tool', name: 'session is now tainted — untrusted content was read', ok: true, limits: ['risky actions will request approval'], ts: Date.now() });
      }
      state.stream = null; render(); scrollToBottom();
      break;
    }
    case 'cancelled':
      state.isThinking = false; state.stream = null; render();
      break;
    case 'approval.request':
      state.pendingApproval = ev;
      state._approvalStart  = Date.now();
      render();
      startApprovalTimer();
      break;
    case 'approval.closed':
      if (state.pendingApproval?.id === ev.id) {
        state.pendingApproval = null;
        stopApprovalTimer();
        render();
      }
      break;
    case 'chat.error':
      state.isThinking = false; state.stream = null;
      state.messages.push({ role: 'assistant', text: `Error: ${esc(ev.message ?? 'unknown error')}`, ts: Date.now() });
      render();
      break;
    default: break;
  }
}

function startApprovalTimer() {
  stopApprovalTimer();
  // Update countdown bar every second
  state._approvalTimer = setInterval(() => {
    if (!state.pendingApproval) { stopApprovalTimer(); return; }
    const elapsed  = Date.now() - state._approvalStart;
    const remaining = Math.max(0, APPROVAL_TIMEOUT_MS - elapsed);
    const pct = (remaining / APPROVAL_TIMEOUT_MS) * 100;
    const fill = document.getElementById('approval-timeout-fill');
    if (fill) fill.style.width = pct + '%';
    // Update seconds text
    const overlay = document.getElementById('approval-overlay');
    if (overlay) {
      const timeSpan = overlay.querySelector('.approval-timeout span');
      if (timeSpan) timeSpan.textContent = `Auto-denies in ${Math.ceil(remaining / 1000)}s`;
    }
    if (remaining === 0) { resolveApproval(false); }
  }, 1000);
}

function stopApprovalTimer() {
  if (state._approvalTimer) { clearInterval(state._approvalTimer); state._approvalTimer = null; }
}

async function cancelChat() {
  await rpcSend('chat.cancel', {}).catch(() => {});
  state.isThinking = false; state.stream = null;
  render();
}

async function loadAudit() {
  try { state.auditEntries = await rpcSend('audit.list', { limit: 100 }); }
  catch { state.auditEntries = []; }
}

async function loadMemory() {
  try { state.memories = await rpcSend('memory.list', { limit: 50 }); }
  catch { state.memories = []; }
}

async function loadSkills() {
  try { state.skills = await rpcSend('skills.list', {}); }
  catch { state.skills = []; }
}

async function loadConfig() {
  try { state.config = await rpcSend('config.get', {}); }
  catch { state.config = {}; }
}

function renderMemoryGrid() {
  const kindIcon = { fact: '💡', preference: '♥', note: '📝' };
  const grid = document.getElementById('memory-grid');
  if (!grid) return;
  grid.innerHTML = state.memories.length ? state.memories.map(m => {
    const isTainted = typeof m.source === 'string' && m.source.startsWith('session-tainted');
    return `
      <div class="memory-card${isTainted ? ' tainted' : ''} animate-in" data-id="${esc(String(m.id))}">
        <div class="memory-kind-icon">${kindIcon[m.kind] ?? '🧠'}</div>
        <div class="memory-body">
          <div class="memory-text">${esc(m.text)}</div>
          <div class="memory-meta">
            <span class="badge badge-muted">${esc(m.kind)}</span>
            <span class="${isTainted ? 'memory-source-tainted' : ''}">${esc(m.source)}</span>
            <span>${new Date(m.created).toLocaleDateString()}</span>
          </div>
        </div>
        <button class="memory-del-btn" data-del-id="${esc(String(m.id))}" title="Forget this memory">${ICONS.trash}</button>
      </div>`;
  }).join('') : '<div class="empty-state">No results.</div>';

  grid.querySelectorAll('[data-del-id]').forEach(btn => {
    btn.addEventListener('click', () => deleteMemory(Number(btn.dataset.delId)));
  });
}

async function deleteMemory(id) {
  if (!confirm('Forget this memory permanently?')) return;
  await rpcSend('memory.delete', { id });
  await loadMemory();
  renderMemoryGrid();
}

async function exportMemory() {
  try {
    const data = await rpcSend('memory.export', {});
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `kestrel-memory-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } catch (e) { showToast(`Export failed: ${e.message}`, 'fail'); }
}

async function saveSettings() {
  const patch = {
    assistant: { name: document.getElementById('set-name')?.value, tone: document.getElementById('set-tone')?.value },
    privacy:   { mode: document.getElementById('set-privacy')?.value },
    policy:    { strictness: document.getElementById('set-strictness')?.value },
  };
  try {
    await rpcSend('config.update', { patch });
    await loadConfig();
    showToast('✔ Settings saved', 'ok');
  } catch (e) {
    showToast(`Failed to save: ${e.message}`, 'fail');
  }
}

function resolveApproval(approved) {
  const a = state.pendingApproval;
  state.pendingApproval = null;
  stopApprovalTimer();
  render();
  if (a) rpcSend('approval.respond', { id: a.id, approved }).catch(() => {});
}

function scrollToBottom() {
  const el = document.getElementById('messages-list');
  if (el) el.scrollTop = el.scrollHeight;
}

// ── Boot ──────────────────────────────────────────────────────────────────────
async function boot() {
  await initRPC();
  if (state.fatal) { render(); return; }

  eventListeners.add(handleEvent);

  // Load data in parallel
  await Promise.all([
    loadConfig(),
    loadSkills(),
    rpcSend('status.get', {}).then(r => { state.status = r; }).catch(() => {}),
  ]);

  // Check if first-run onboarding is needed
  const needsOnboarding = !state.config?.assistant?.name ||
    state.config?.assistant?.name === 'Kestrel' && !state.config?.local?.roots?.length &&
    !state.demo;

  if (needsOnboarding && !state.demo) {
    state.view = 'onboarding';
  }

  render();
}

boot();

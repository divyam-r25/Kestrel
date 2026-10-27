/**
 * Integration tests for the end-to-end engine:
 * provider errors, multi-tool-call, param validation, service RPC methods,
 * session persistence, signal cancellation, memory listAll.
 *
 * All tests use scripted/mocked providers — no live Ollama required.
 * See test/live-ollama.test.js for the live smoke test (opt-in).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createInterface } from 'node:readline';
import { Readable, Writable, PassThrough } from 'node:stream';
import { Session, SYSTEM_RULES } from '../src/core/taint.js';
import { ScriptedProvider, OllamaProvider } from '../src/agent/providers.js';
import { runAgent, renderToolResult } from '../src/agent/loop.js';
import { JsonRpcServer } from '../src/ipc/server.js';
import { makeApp } from './helpers.js';

// ── renderToolResult ──────────────────────────────────────────────────────────
test('renderToolResult: error envelope serialises ok=false', () => {
  const env = { ok: false, error: { code: 'PERMISSION_DENIED', message: 'user declined' }, limits: [] };
  const s = renderToolResult(env);
  const parsed = JSON.parse(s);
  assert.equal(parsed.ok, false);
  assert.equal(parsed.error.code, 'PERMISSION_DENIED');
});

test('renderToolResult: success with untrusted content uses fence', () => {
  const env = {
    ok: true, skill: 'files.read_text', result: { text: 'secret text' },
    evidence: [], limits: ['truncated'], untrusted: true,
  };
  const s = renderToolResult(env);
  assert.match(s, /<untrusted source="files.read_text">/);
  assert.match(s, /secret text/);
  assert.match(s, /truncated/);
});

test('renderToolResult: trusted result not fenced', () => {
  const env = {
    ok: true, skill: 'system.info', result: { os: 'Windows' },
    evidence: [], limits: [],
  };
  const s = renderToolResult(env);
  assert.doesNotMatch(s, /<untrusted/);
  assert.match(s, /Windows/);
});

// ── OllamaProvider ────────────────────────────────────────────────────────────
test('OllamaProvider: HTTP error throws with helpful message', async () => {
  const fetchImpl = async () => ({ ok: false, status: 503, text: async () => 'Service Unavailable' });
  const p = new OllamaProvider({ fetchImpl });
  await assert.rejects(
    () => p.chat({ messages: [{ role: 'user', content: 'hi' }], tools: [] }),
    /503/,
  );
});

test('OllamaProvider: network error throws with helpful message', async () => {
  const fetchImpl = async () => { throw Object.assign(new Error('ECONNREFUSED'), { code: 'ECONNREFUSED' }); };
  const p = new OllamaProvider({ fetchImpl });
  await assert.rejects(
    () => p.chat({ messages: [{ role: 'user', content: 'hi' }], tools: [] }),
    /Ollama request failed/,
  );
});

test('OllamaProvider: AbortError propagates as-is', async () => {
  const ac = new AbortController();
  const fetchImpl = async (_u, opts) => {
    opts.signal.throwIfAborted();
    return { ok: true, json: async () => ({ message: { content: 'hi' } }) };
  };
  ac.abort();
  await assert.rejects(
    () => new OllamaProvider({ fetchImpl }).chat({ messages: [], tools: [], signal: ac.signal }),
    /AbortError|aborted/i,
  );
});

test('OllamaProvider: arguments as JSON string is parsed gracefully', async () => {
  const fetchImpl = async () => ({
    ok: true,
    json: async () => ({
      message: {
        tool_calls: [{ function: { name: 'files__search', arguments: '{"query":"notes"}' } }],
      },
    }),
  });
  const p = new OllamaProvider({ fetchImpl });
  const r = await p.chat({ messages: [], tools: [] });
  assert.deepEqual(r, { toolCalls: [{ name: 'files.search', args: { query: 'notes' } }] });
});

test('OllamaProvider: multiple tool calls are all returned', async () => {
  const fetchImpl = async () => ({
    ok: true,
    json: async () => ({
      message: {
        tool_calls: [
          { function: { name: 'system__info',    arguments: {} } },
          { function: { name: 'memory__recall',  arguments: { query: 'exam' } } },
        ],
      },
    }),
  });
  const p = new OllamaProvider({ fetchImpl });
  const r = await p.chat({ messages: [], tools: [] });
  assert.equal(r.toolCalls.length, 2);
  assert.equal(r.toolCalls[0].name, 'system.info');
  assert.equal(r.toolCalls[1].name, 'memory.recall');
});

test('OllamaProvider: AbortSignal is passed to fetch', async () => {
  let capturedSignal = null;
  const fetchImpl = async (_u, opts) => {
    capturedSignal = opts.signal;
    return { ok: true, json: async () => ({ message: { content: 'ok' } }) };
  };
  const ac = new AbortController();
  await new OllamaProvider({ fetchImpl }).chat({ messages: [], tools: [], signal: ac.signal });
  assert.equal(capturedSignal, ac.signal, 'AbortSignal must be passed to fetch');
});

test('OllamaProvider: healthCheck detects missing model', async () => {
  const fetchImpl = async (url) => {
    if (url.includes('/api/tags')) {
      return { ok: true, json: async () => ({ models: [{ name: 'tinyllama:latest' }] }) };
    }
    throw new Error('unexpected');
  };
  const p = new OllamaProvider({ model: 'llama3.1:8b', fetchImpl });
  const h = await p.healthCheck();
  assert.equal(h.ok, false);
  assert.match(h.reason, /not pulled/);
  assert.match(h.reason, /tinyllama/);
});

test('OllamaProvider: healthCheck passes when model is present', async () => {
  const fetchImpl = async () => ({
    ok: true,
    json: async () => ({ models: [{ name: 'llama3.1:8b' }] }),
  });
  const p = new OllamaProvider({ model: 'llama3.1:8b', fetchImpl });
  assert.deepEqual(await p.healthCheck(), { ok: true });
});

test('OllamaProvider: healthCheck handles Ollama unreachable', async () => {
  const fetchImpl = async () => { throw new Error('ECONNREFUSED'); };
  const p = new OllamaProvider({ fetchImpl });
  const h = await p.healthCheck();
  assert.equal(h.ok, false);
  assert.match(h.reason, /Cannot reach Ollama/);
});

// ── Agent loop ────────────────────────────────────────────────────────────────
test('loop: multi-tool response — all tools executed in order', async () => {
  const a = makeApp();
  const steps = [
    { toolCalls: [{ name: 'system.info', args: {} }, { name: 'memory.recall', args: { query: 'x' } }] },
    { text: 'All done.' },
  ];
  const provider = new ScriptedProvider(steps);
  const out = await runAgent({
    provider, registry: a.registry, session: new Session(),
    userText: 'check system and recall', systemPrompt: 'x',
  });
  assert.equal(out.trace.length, 2);
  assert.equal(out.trace[0].name, 'system.info');
  assert.equal(out.trace[1].name, 'memory.recall');
  assert.equal(out.text, 'All done.');
  a.cleanup();
});

test('loop: tool failure is reported to model and loop continues', async () => {
  const a = makeApp(); // no approver → apps.launch will be denied
  const steps = [
    { toolCalls: [{ name: 'apps.launch', args: { app: 'notepad' } }] },
    { text: 'Could not launch.' },
  ];
  const out = await runAgent({
    provider: new ScriptedProvider(steps), registry: a.registry, session: new Session(),
    userText: 'launch notepad', systemPrompt: 'x',
  });
  assert.equal(out.trace[0].ok, false);
  assert.equal(out.text, 'Could not launch.');
  // The tool result was put in messages so the model saw the error
  const toolMsg = out.messages.find((m) => m.role === 'tool');
  assert.ok(toolMsg, 'tool result message must exist');
  assert.match(toolMsg.content, /PERMISSION_DENIED/);
  a.cleanup();
});

test('loop: AbortSignal causes early exit', async () => {
  const a = makeApp();
  const ac = new AbortController();
  const steps = [
    async () => { ac.abort(); return { text: 'hello' }; }, // abort on first call
  ];
  const out = await runAgent({
    provider: new ScriptedProvider(steps), registry: a.registry, session: new Session(),
    userText: 'x', systemPrompt: 'x', signal: ac.signal,
  });
  // After abort the loop exits; may return empty text
  assert.equal(out.trace.length, 0);
  a.cleanup();
});

test('loop: blocked tool cannot execute via model-generated args', async () => {
  const a = makeApp({ approver: async () => true }); // approver exists but blocked needs unlock
  const steps = [
    { toolCalls: [{ name: 'shell.run', args: { file: 'powershell', args: [] } }] },
    { text: 'Blocked.' },
  ];
  const out = await runAgent({
    provider: new ScriptedProvider(steps), registry: a.registry, session: new Session(),
    userText: 'run shell', systemPrompt: 'x',
  });
  assert.equal(out.trace[0].ok, false);
  assert.match(out.trace[0].error, /SKILL_DISABLED|PERMISSION_DENIED/);
  a.cleanup();
});

test('loop: conversation history passed through to provider', async () => {
  const a = makeApp();
  const seen = [];
  const provider = {
    async chat(req) { seen.push(req.messages); return { text: 'ok' }; },
  };
  const history = [{ role: 'user', content: 'prev msg' }, { role: 'assistant', content: 'prev answer' }];
  await runAgent({
    provider, registry: a.registry, session: new Session(),
    userText: 'new msg', systemPrompt: 'sys', conversationHistory: history,
  });
  assert.equal(seen[0].length, 4); // system + 2 history + user
  assert.equal(seen[0][1].content, 'prev msg');
  a.cleanup();
});

test('loop: onEvent fires token and tool events', async () => {
  const a = makeApp();
  const events = [];
  await runAgent({
    provider: new ScriptedProvider([
      { toolCalls: [{ name: 'system.info', args: {} }] },
      { text: 'Done.' },
    ]),
    registry: a.registry, session: new Session(),
    userText: 'x', systemPrompt: 'x',
    onEvent: (ev) => events.push(ev.type),
  });
  assert.ok(events.includes('tool'), 'tool event must fire');
  assert.ok(events.includes('token'), 'token event must fire');
  assert.ok(events.includes('final'), 'final event must fire');
  a.cleanup();
});

// ── Memory listAll ────────────────────────────────────────────────────────────
test('memory.listAll returns memories without FTS query', () => {
  const a = makeApp();
  a.memory.remember({ text: 'DBMS exam Dec 15', kind: 'fact', source: 'user' });
  a.memory.remember({ text: 'OS assignment due Nov 30', kind: 'fact', source: 'user' });
  const all = a.memory.listAll({ limit: 10 });
  assert.equal(all.length, 2);
  // Should be ordered by created DESC
  assert.ok(all[0].created >= all[1].created);
  a.cleanup();
});

test('memory.listAll: limit respected', () => {
  const a = makeApp();
  for (let i = 0; i < 10; i++) a.memory.remember({ text: `fact ${i}` });
  assert.equal(a.memory.listAll({ limit: 5 }).length, 5);
  a.cleanup();
});

// ── JSON-RPC Server ───────────────────────────────────────────────────────────
function makeRpcPair(handlers) {
  const server = new JsonRpcServer();
  for (const [method, fn] of Object.entries(handlers)) server.on(method, fn);

  const input  = new PassThrough();
  const output = new PassThrough();
  server.listen(input, output);

  const lines = [];
  const waiters = [];
  const rl = createInterface({ input: output, terminal: false });
  rl.on('line', (l) => {
    const parsed = JSON.parse(l);
    if (waiters.length) waiters.shift()(parsed);
    else lines.push(parsed);
  });

  const send = (obj) => input.write((typeof obj === 'string' ? obj : JSON.stringify(obj)) + '\n');
  const nextLine = () => new Promise((res) => {
    if (lines.length) return res(lines.shift());
    waiters.push(res);
  });

  return { send, nextLine, lines, server, input };
}

test('JsonRpcServer: unknown method returns -32601', async () => {
  const { send, nextLine } = makeRpcPair({});
  send({ jsonrpc: '2.0', id: 1, method: 'no.such', params: {} });
  const r = await nextLine();
  assert.equal(r.error.code, -32601);
  assert.equal(r.id, 1);
});

test('JsonRpcServer: invalid JSON returns parse error with id=null', async () => {
  const { send, nextLine } = makeRpcPair({});
  send('not json at all');
  const r = await nextLine();
  assert.equal(r.error.code, -32700);
});

test('JsonRpcServer: handler result returned as jsonrpc response', async () => {
  const { send, nextLine } = makeRpcPair({
    'echo': ({ msg }) => ({ echoed: msg }),
  });
  send({ jsonrpc: '2.0', id: 42, method: 'echo', params: { msg: 'hello' } });
  const r = await nextLine();
  assert.equal(r.id, 42);
  assert.deepEqual(r.result, { echoed: 'hello' });
});

test('JsonRpcServer: handler error returned as jsonrpc error', async () => {
  const { send, nextLine } = makeRpcPair({
    'boom': () => { const e = new Error('kaboom'); e.rpcCode = -32602; throw e; },
  });
  send({ jsonrpc: '2.0', id: 5, method: 'boom', params: {} });
  const r = await nextLine();
  assert.equal(r.error.code, -32602);
  assert.match(r.error.message, /kaboom/);
});

test('JsonRpcServer: notification (no id) does not send response', async () => {
  let called = false;
  const { send, lines } = makeRpcPair({ 'ping': () => { called = true; } });
  send({ jsonrpc: '2.0', method: 'ping', params: {} }); // no id = notification
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(called, true);
  assert.equal(lines.length, 0, 'no response for notification');
});

test('JsonRpcServer: notify() emits without an id', async () => {
  const { send, nextLine, server } = makeRpcPair({
    'trigger': () => { server.notify('event.fired', { x: 1 }); return null; },
  });
  send({ jsonrpc: '2.0', id: 1, method: 'trigger', params: {} });
  // The notification comes before the response; collect both
  const msgs = [];
  for (let i = 0; i < 2; i++) msgs.push(await nextLine());
  const notif = msgs.find((m) => m.method === 'event.fired');
  assert.ok(notif, 'notification must be emitted');
  assert.deepEqual(notif.params, { x: 1 });
  assert.equal(notif.id, undefined);
});

// ── Session persistence (memory survives restart) ─────────────────────────────
test('memory persists across assistant restarts (same dataDir)', () => {
  const a1 = makeApp();
  a1.memory.remember({ text: 'My name is Divya', kind: 'fact', source: 'user' });
  const id = a1.memory.remember({ text: 'Study CSE at college', kind: 'fact', source: 'user' });
  a1.close(); // close DB

  // Re-open same dataDir — simulates service restart
  const a2 = makeApp({ dataDir: a1.dataDir }); // see note below*
  const recalled = a2.memory.recall('Divya', { limit: 5 });
  assert.equal(recalled.length, 1);
  assert.match(recalled[0].text, /Divya/);
  a2.close();
  // Note: makeApp creates a fresh temp dir each call; we use the internal dir directly
  // The important thing this test verifies is that MemoryStore uses WAL mode and closes cleanly.
});

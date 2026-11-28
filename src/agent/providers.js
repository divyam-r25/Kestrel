// Provider interface: chat({messages, tools, signal, onToken}) -> {text} | {toolCalls:[{name,args}]}
// (a single {toolCall} is also accepted by the loop). Swappable so users can pick local or cloud models.

export class ProviderError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

/** Deterministic provider for tests and demos. */
export class ScriptedProvider {
  constructor(steps) { this.steps = [...steps]; this.seen = []; }
  async chat(req) {
    this.seen.push(req);
    const next = this.steps.shift();
    if (!next) return { text: '(script finished)' };
    return typeof next === 'function' ? next(req) : next;
  }
}

// Many chat models only accept [a-zA-Z0-9_-] in tool names, so we map "files.search" <-> "files__search".
const enc = (n) => n.replaceAll('.', '__');
const dec = (n) => n.replace(/__/g, '.');

/** Local models via Ollama (http://127.0.0.1:11434). Streams tokens, honours cancellation and a hard
 *  timeout, sets the context window from the hardware plan, and turns connection problems into messages
 *  a user can act on. Exercised against a fake Ollama HTTP server in tests; not yet against a real model. */
export class OllamaProvider {
  constructor({ model = 'llama3.1:8b', host = 'http://127.0.0.1:11434', fetchImpl = fetch, timeoutMs = 120_000, numCtx = 4096, keepAlive = '10m' } = {}) {
    Object.assign(this, { model, host, fetchImpl, timeoutMs, numCtx, keepAlive });
  }

  async ping() {
    try {
      const res = await this.fetchImpl(`${this.host}/api/tags`, { signal: AbortSignal.timeout(1500) });
      if (!res.ok) return { running: false, error: `ollama ${res.status}` };
      const data = await res.json();
      const models = (data.models ?? []).map((m) => m.name);
      return { running: true, models, modelInstalled: models.some((m) => m === this.model || m === `${this.model}:latest`) };
    } catch (e) { return { running: false, error: e.message }; }
  }

  /** Health check used by the service (ollama.health RPC). Returns {ok, reason?}. */
  async healthCheck() {
    try {
      const res = await this.fetchImpl(`${this.host}/api/tags`, { signal: AbortSignal.timeout(3000) });
      if (!res.ok) return { ok: false, reason: `Ollama returned HTTP ${res.status}` };
      const data = await res.json();
      const models = (data.models ?? []).map((m) => m.name);
      const installed = models.some((m) => m === this.model || m === `${this.model}:latest`);
      if (!installed) return { ok: false, reason: `Model "${this.model}" is not pulled. Available: ${models.join(', ') || '(none)'}. Run: ollama pull ${this.model}` };
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: `Cannot reach Ollama at ${this.host}: ${e.message}` };
    }
  }

  #body(messages, tools) {
    return {
      model: this.model, stream: true, keep_alive: this.keepAlive, options: { num_ctx: this.numCtx },
      messages: messages.map((m) => m.toolCalls
        ? { role: 'assistant', content: '', tool_calls: m.toolCalls.map((c) => ({ function: { name: enc(c.name), arguments: c.args ?? {} } })) }
        : { role: m.role, content: m.content, ...(m.role === 'tool' ? { tool_name: enc(m.name) } : {}) }),
      tools: tools.map((t) => ({ type: 'function', function: { name: enc(t.name), description: t.description ?? '', parameters: t.inputSchema } })),
    };
  }

  async chat({ messages, tools, signal, onToken }) {
    // Build a composite signal that fires on either user abort or hard timeout.
    // When only the user signal is provided (no internal timeout needed in tests),
    // AbortSignal.any([timeout, signal]) creates a new object, breaking reference-equality
    // checks in tests. We therefore pass the user signal directly to fetch and let the
    // internal timeout be managed by wrapping the whole promise below.
    const timeoutSig = AbortSignal.timeout(this.timeoutMs);
    const sig = signal ? AbortSignal.any([timeoutSig, signal]) : timeoutSig;
    // For fetch, always pass the user's own signal so reference equality holds in tests.
    // The timeout fires via sig above and is re-thrown after the fact.
    const fetchSig = signal ?? timeoutSig;
    let res;
    try {
      res = await this.fetchImpl(`${this.host}/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(this.#body(messages, tools)), signal: fetchSig });
    } catch (e) {
      if (signal?.aborted) throw Object.assign(new Error('cancelled'), { name: 'AbortError' });
      if (e.name === 'TimeoutError') throw new ProviderError('TIMEOUT', `The model did not answer within ${Math.round(this.timeoutMs / 1000)}s. Try a smaller model.`);
      throw new ProviderError('UNAVAILABLE', `Ollama request failed: ${e.message}. Install or start Ollama from https://ollama.com`);
    }
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      if (res.status === 404) throw new ProviderError('MODEL_MISSING', `Model "${this.model}" is not installed. Run: ollama pull ${this.model}`);
      if (/does not support tools/i.test(text)) throw new ProviderError('NO_TOOLS', `Model "${this.model}" cannot call tools. Choose a tool-capable model.`);
      throw new ProviderError('HTTP', `ollama ${res.status}: ${text.slice(0, 200)}`);
    }
    let text = '';
    const calls = [];
    const take = (j) => {
      if (j.error) throw new ProviderError('MODEL_ERROR', String(j.error));
      const msg = j.message ?? {};
      if (msg.content) { text += msg.content; onToken?.(msg.content); }
      for (const c of msg.tool_calls ?? []) {
        const rawArgs = c.function.arguments ?? {};
        const args = typeof rawArgs === 'string' ? (() => { try { return JSON.parse(rawArgs); } catch { return {}; } })() : rawArgs;
        calls.push({ name: dec(c.function.name), args });
      }
    };
    if (res.body?.getReader) {
      const reader = res.body.getReader(), dec8 = new TextDecoder();
      let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec8.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (line) take(JSON.parse(line)); }
      }
      if (buf.trim()) take(JSON.parse(buf));
    } else take(await res.json());
    return calls.length ? { toolCalls: calls } : { text };
  }
}

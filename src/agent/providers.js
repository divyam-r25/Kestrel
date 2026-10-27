/**
 * Provider interface: chat({ messages, tools, signal }) → { text } | { toolCalls: [{name,args}] }
 *
 * Breaking change vs the old interface: the return type for tool calls is now `toolCalls` (plural
 * array) instead of `toolCall` (singular object). The loop is updated accordingly.
 */

// ── ScriptedProvider ─────────────────────────────────────────────────────────
/** Deterministic provider for tests and demos. Step through a pre-canned response list. */
export class ScriptedProvider {
  constructor(steps) { this.steps = [...steps]; this.seen = []; }
  async chat(req) {
    this.seen.push(req);
    const next = this.steps.shift();
    if (!next) return { text: '(script finished)' };
    const r = typeof next === 'function' ? next(req) : next;
    // Normalise old single-toolCall format so tests don't break
    if (r.toolCall) return { toolCalls: [r.toolCall] };
    return r;
  }
}

// ── Name encoding ─────────────────────────────────────────────────────────────
// Many chat models only accept [a-zA-Z0-9_-] in tool names; map "files.search" ↔ "files__search"
const enc = (n) => n.replaceAll('.', '__');
const dec = (n) => n.replaceAll('__', '.');

// ── OllamaProvider ────────────────────────────────────────────────────────────
/**
 * Local models via Ollama (http://127.0.0.1:11434).
 *
 * Configuration (first match wins):
 *   1. Constructor options: { model, host }
 *   2. Environment: KESTREL_OLLAMA_MODEL, KESTREL_OLLAMA_HOST
 *   3. Defaults: llama3.1:8b, http://127.0.0.1:11434
 *
 * Verified against Ollama /api/chat tool-calling format as of 2024-Q4.
 * Notable quirks handled:
 *   - arguments can be a JSON object (normal) OR a JSON string (some builds) → normalised
 *   - multiple tool_calls per response → returned as toolCalls array
 *   - AbortSignal threaded into fetch so cancellation actually stops the HTTP request
 */
export class OllamaProvider {
  constructor({
    model = process.env.KESTREL_OLLAMA_MODEL ?? 'llama3.1:8b',
    host = process.env.KESTREL_OLLAMA_HOST ?? 'http://127.0.0.1:11434',
    fetchImpl = fetch,
  } = {}) {
    this.model = model;
    this.host = host.replace(/\/$/, ''); // strip trailing slash
    this.fetchImpl = fetchImpl;
  }

  /**
   * Check Ollama reachability and whether the configured model is pulled.
   * Returns { ok: true } or { ok: false, reason: string }.
   * Does NOT throw — caller decides how to handle.
   */
  async healthCheck() {
    try {
      const res = await this.fetchImpl(`${this.host}/api/tags`, {
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return { ok: false, reason: `Ollama /api/tags returned HTTP ${res.status}` };
      const data = await res.json();
      const models = (data.models ?? []).map((m) => m.name);
      const found = models.some(
        (m) => m === this.model || m.startsWith(this.model.replace(/:latest$/, '') + ':'),
      );
      if (!found) {
        return {
          ok: false,
          reason: `Model "${this.model}" is not pulled. Run: ollama pull ${this.model}\n` +
                  `Available models: ${models.join(', ') || '(none)'}`,
        };
      }
      return { ok: true };
    } catch (e) {
      return {
        ok: false,
        reason: `Cannot reach Ollama at ${this.host}. Is it running?\n` +
                `Start it with: ollama serve\nUnderlying error: ${e.message}`,
      };
    }
  }

  /**
   * Send a chat request.
   * @param {{ messages: object[], tools: object[], signal?: AbortSignal }} req
   * @returns {Promise<{ text: string } | { toolCalls: {name:string, args:object}[] }>}
   */
  async chat({ messages, tools, signal }) {
    const body = {
      model: this.model,
      stream: false,
      messages: messages.map((m) => {
        // Assistant tool-call turn: must mirror what Ollama returned exactly
        if (m.toolCalls) {
          return {
            role: 'assistant',
            content: '',
            tool_calls: m.toolCalls.map((tc) => ({
              function: { name: enc(tc.name), arguments: tc.args ?? {} },
            })),
          };
        }
        // Tool result turn
        if (m.role === 'tool') {
          return { role: 'tool', content: m.content };
        }
        return { role: m.role, content: m.content ?? '' };
      }),
      tools: tools.map((t) => ({
        type: 'function',
        function: {
          name: enc(t.name),
          description: t.description ?? '',
          parameters: t.inputSchema ?? { type: 'object', properties: {} },
        },
      })),
    };

    let res;
    try {
      res = await this.fetchImpl(`${this.host}/api/chat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal,
      });
    } catch (e) {
      if (e.name === 'AbortError') throw e; // propagate cancellation
      throw new Error(
        `Ollama request failed: ${e.message}\n` +
        `Is Ollama running at ${this.host}? Try: ollama serve`,
      );
    }

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Ollama HTTP ${res.status}: ${body.slice(0, 200)}`);
    }

    const data = await res.json();
    const rawCalls = data.message?.tool_calls;

    if (rawCalls?.length) {
      const toolCalls = rawCalls.map((c) => {
        const fn = c.function ?? c;
        // Ollama sometimes returns arguments as a JSON string instead of an object
        let args = fn.arguments ?? {};
        if (typeof args === 'string') {
          try { args = JSON.parse(args); } catch { args = {}; }
        }
        return { name: dec(fn.name), args };
      });
      return { toolCalls };
    }

    return { text: data.message?.content ?? '' };
  }
}

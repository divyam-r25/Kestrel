/**
 * JSON-RPC 2.0 server over stdio (newline-delimited JSON).
 * The desktop shell starts this process and talks to it over pipes. It is NOT exposed on any TCP port.
 * If a TCP mode is ever added it must bind to 127.0.0.1 and require a random per-launch token.
 */
import { createInterface } from 'node:readline';

export const rpcError = (code, message) => Object.assign(new Error(message), { rpcCode: code });

export class JsonRpcServer {
  constructor() {
    this.handlers = new Map();
    this.pending = new Map(); // id -> { resolve, reject } for outbound requests (JSON-RPC style replies)
    this.nextId = 1;
    this._send = null;
  }

  on(method, fn) { this.handlers.set(method, fn); return this; }

  /** Server -> client request that expects a JSON-RPC response. */
  request(method, params) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => { this.pending.set(id, { resolve, reject }); this._send?.({ jsonrpc: '2.0', id, method, params }); });
  }

  /** Server -> client notification (no reply expected). */
  notify(method, params) { this._send?.({ jsonrpc: '2.0', method, params }); }

  listen(input, output) {
    const write = (obj) => output.write(JSON.stringify(obj) + '\n');
    this._send = write;
    const rl = createInterface({ input, terminal: false });
    rl.on('line', async (line) => {
      let msg;
      try { msg = JSON.parse(line); } catch { return write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); }
      // A buggy or hostile client must never be able to crash the service.
      if (msg === null || typeof msg !== 'object' || Array.isArray(msg)) return write({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } });

      if (msg.method === undefined && (msg.result !== undefined || msg.error !== undefined)) {
        const p = this.pending.get(msg.id);
        if (p) { this.pending.delete(msg.id); msg.error ? p.reject(Object.assign(new Error(String(msg.error.message)), { rpcCode: msg.error.code })) : p.resolve(msg.result); }
        return;
      }

      const { id, method, params } = msg;
      const handler = typeof method === 'string' ? this.handlers.get(method) : null;
      if (!handler) { if (id !== undefined) write({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } }); return; }
      try {
        const result = await handler(params && typeof params === 'object' ? params : {});
        if (id !== undefined) write({ jsonrpc: '2.0', id, result: result ?? null });
      } catch (e) {
        if (id !== undefined) write({ jsonrpc: '2.0', id, error: { code: e?.rpcCode ?? -32000, message: String(e?.message ?? e) } });
      }
    });
    rl.on('close', () => process.exit(0));
  }
}

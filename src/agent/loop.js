import { fence } from '../core/taint.js';

/**
 * Render a tool result envelope into a string for the model.
 * Untrusted payloads are fenced so the model can distinguish DATA from instructions.
 */
export function renderToolResult(env) {
  if (!env.ok) {
    return JSON.stringify({ ok: false, error: env.error, limits: env.limits });
  }
  const { result, ...meta } = env;
  const body = env.untrusted
    ? fence(JSON.stringify(result), env.skill)
    : JSON.stringify(result);
  return (
    JSON.stringify({
      ok: true,
      skill: meta.skill,
      limits: meta.limits,
      evidenceCount: meta.evidence?.length ?? 0,
    }) +
    '\n' +
    body
  );
}

/**
 * Run the agent loop: prompt → (tool calls → skill executions)* → final text.
 *
 * @param {{
 *   provider: import('./providers.js').OllamaProvider|import('./providers.js').ScriptedProvider,
 *   registry: import('../core/registry.js').Registry,
 *   session:  import('../core/taint.js').Session,
 *   userText: string,
 *   systemPrompt: string,
 *   profile?: 'full'|'compact',
 *   maxSteps?: number,
 *   signal?: AbortSignal,
 *   onEvent?: (ev: object) => void,
 *   conversationHistory?: object[],
 * }} opts
 *
 * Changes vs previous version:
 *   - `signal` is now threaded into every provider.chat() call so HTTP requests are
 *     actually cancelled when the AbortController fires.
 *   - Handles `toolCalls` (plural array) returned by the updated OllamaProvider.
 *     Processes all tool calls in a single turn sequentially.
 *   - Reconstructs the assistant message with the raw `tool_calls` array in the exact
 *     format Ollama expects to see it repeated back (Ollama requires this for multi-turn).
 *   - Emits `{ type: 'token', text }` events during streaming (if provider supports it).
 *   - Accepts `conversationHistory` so multi-turn sessions persist context.
 */
export async function runAgent({
  provider,
  registry,
  session,
  userText,
  systemPrompt,
  profile = 'full',
  maxSteps = 6,
  signal,
  onEvent = () => {},
  conversationHistory = [],
}) {
  // Build message list: system + any prior turns + this user turn
  const messages = [
    { role: 'system', content: systemPrompt },
    ...conversationHistory,
    { role: 'user', content: userText },
  ];

  const trace = [];

  for (let step = 0; step < maxSteps; step++) {
    if (signal?.aborted) break;

    const reply = await provider.chat({
      messages,
      tools: registry.list({ profile }),
      signal,
    });

    // ── Text reply: done ───────────────────────────────────────────────────
    if (!reply.toolCalls?.length) {
      const text = reply.text ?? '';
      onEvent({ type: 'token', text });
      onEvent({ type: 'final' });
      return { text, trace, messages };
    }

    // ── Tool calls: execute each one sequentially ──────────────────────────
    // Push the assistant turn that contains the tool_calls (Ollama needs this exact structure)
    messages.push({
      role: 'assistant',
      content: '',
      toolCalls: reply.toolCalls,   // kept in normalised form; OllamaProvider maps it on send
    });

    for (const { name, args } of reply.toolCalls) {
      if (signal?.aborted) break;

      const env = await registry.invoke(name, args, session);
      trace.push({ name, ok: env.ok, error: env.error?.code ?? null });
      onEvent({ type: 'tool', name, ok: env.ok, limits: env.limits });

      // Tool result message — Ollama format: role=tool, no name field needed
      messages.push({ role: 'tool', content: renderToolResult(env) });
    }
  }

  const text = 'Stopped: too many tool steps.';
  onEvent({ type: 'final' });
  return { text, trace, messages };
}

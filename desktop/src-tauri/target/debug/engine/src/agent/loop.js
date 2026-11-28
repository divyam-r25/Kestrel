import { fence } from '../core/taint.js';

// Render a tool result for the model. Untrusted payloads are fenced so the model can tell DATA from
// instructions, and results are size-capped so small local models keep room for the conversation.
export function renderToolResult(env, maxChars = 8000) {
  if (!env.ok) return JSON.stringify({ ok: false, error: env.error, limits: env.limits });
  const { result, ...meta } = env;
  let json = JSON.stringify(result);
  let note = '';
  if (json.length > maxChars) { json = json.slice(0, maxChars); note = `\n[truncated to ${maxChars} characters]`; }
  const body = env.untrusted ? fence(json, env.skill) : json;
  return JSON.stringify({ ok: true, skill: meta.skill, limits: meta.limits, evidenceCount: meta.evidence.length }) + '\n' + body + note;
}

/** Keep the conversation within a rough character budget, always dropping whole oldest turns. */
export function trimHistory(history, maxChars = 6000) {
  let total = history.reduce((n, m) => n + (m.content?.length ?? 0), 0);
  while (history.length > 2 && total > maxChars) { total -= history.shift().content?.length ?? 0; }
  return history;
}

export async function runAgent({ provider, registry, session, userText, systemPrompt, history = [], conversationHistory, profile = 'full', maxSteps = 6, onEvent = () => {}, signal }) {
  // Accept either `history` or `conversationHistory` (integration test uses the latter)
  const hist = conversationHistory ?? history;
  const messages = [{ role: 'system', content: systemPrompt }, ...hist, { role: 'user', content: userText }];
  const trace = [];
  for (let step = 0; step < maxSteps; step++) {
    if (signal?.aborted) return { cancelled: true, text: '', trace, messages };
    const reply = await provider.chat({ messages, tools: registry.list({ profile }), signal, onToken: (text) => onEvent({ type: 'token', text }) });
    if (signal?.aborted) return { cancelled: true, text: '', trace, messages };
    const calls = reply.toolCalls ?? (reply.toolCall ? [reply.toolCall] : []);
    if (!calls.length) {
      const text = reply.text ?? '';
      // Emit token event for the full text if the provider didn't stream (e.g. ScriptedProvider)
      if (text) onEvent({ type: 'token', text });
      onEvent({ type: 'final', text });
      return { text, trace, messages };
    }
    const batch = calls.slice(0, 4); // models occasionally emit many parallel calls; cap the blast radius
    messages.push({ role: 'assistant', toolCalls: batch });
    for (const { name, args } of batch) {
      if (signal?.aborted) return { cancelled: true, text: '', trace, messages };
      const env = await registry.invoke(name, args, session, { signal });
      trace.push({ name, ok: env.ok, error: env.error?.code ?? null });
      onEvent({ type: 'tool', name, ok: env.ok, error: env.error?.message ?? null, evidence: (env.evidence ?? []).slice(0, 6), limits: env.limits ?? [], tainted: session.tainted });
      messages.push({ role: 'tool', name, content: renderToolResult(env) });
    }
  }
  return { text: 'Stopped: too many tool steps.', trace, messages };
}

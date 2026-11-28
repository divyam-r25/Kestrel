// Every dynamic value that reaches innerHTML must pass through esc(). Model output, tool names,
// file names, memory text and approval arguments are all attacker-influenced (prompt injection).
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"'`]/g, (c) => MAP[c]);
export const renderText = (v) => esc(v).replace(/\r?\n/g, '<br>');

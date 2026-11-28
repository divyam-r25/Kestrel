import { defineSkill } from '../core/skill.js';
import { resolveInRoots } from '../core/sandbox.js';

// apps.launch opens a SMALL, FIXED list of applications. It is deliberately not a general "run any
// program" tool (that is shell.run, which is blocked by default). Names map to Windows executables that
// ship in System32 so they resolve without a shell. Users can extend the list in local settings
// (never from a downloaded config) via ctx.extraApps = { friendlyName: 'C:\\full\\path\\app.exe' }.
export const BUILTIN_APPS = Object.freeze({
  notepad: 'notepad.exe',
  calculator: 'calc.exe',
  paint: 'mspaint.exe',
  explorer: 'explorer.exe',        // also opens a folder or file with its default app
  'task-manager': 'taskmgr.exe',
  'snipping-tool': 'SnippingTool.exe',
});
// "-x" or a Windows-style switch such as "/c", "/select," or "/k calc" (but not a path like "/tmp/a.txt")
const FLAG_LIKE = /^(-|\/[A-Za-z?]{1,12}(?:[:=,\s]|$))/;
const URL_OK = /^https?:\/\/[^\s"'<>^&|%]+$/i;

export const appsLaunch = defineSkill({
  name: 'apps.launch', pack: 'core', tier: 'ask', sideEffects: 'process',
  description: 'Open an application from the allowed list (notepad, calculator, paint, explorer, task-manager, snipping-tool). Explorer can open a folder or file. Asks for approval.',
  inputSchema: {
    type: 'object', required: ['app'],
    properties: {
      app: { type: 'string', minLength: 1, maxLength: 60, description: 'Friendly app name from the allowed list' },
      target: { type: 'string', maxLength: 500, description: 'Optional file or folder inside an allowed folder (explorer, notepad), or an https URL (explorer)' },
    },
  },
  async run({ app, target }, ctx) {
    const platform = ctx.platform ?? process.platform;
    const table = { ...BUILTIN_APPS, ...(ctx.extraApps ?? {}) };
    const key = app.toLowerCase();
    const exe = Object.hasOwn(table, key) ? table[key] : null;
    if (!exe) throw new Error(`"${app}" is not in the allowed app list: ${Object.keys(table).join(', ')}`);
    if (platform !== 'win32' && !ctx.allowNonWindowsLaunch) throw new Error('apps.launch is available on Windows only in this build');

    const args = [];
    if (target !== undefined) {
      if (FLAG_LIKE.test(target)) throw new Error('flags are not accepted; pass a file, folder or https URL');
      if (/^https?:/i.test(target)) {
        if (!URL_OK.test(target) || key !== 'explorer') throw new Error('URLs are only accepted for explorer and must be plain http(s) links');
        args.push(target);
      } else {
        args.push(resolveInRoots(target, ctx.roots, ctx.sandboxOpts));
      }
    }
    const r = await ctx.launch(exe, args);
    return {
      result: { launched: key, pid: r?.pid ?? null, target: args[0] ?? null },
      evidence: [{ type: 'process', ref: exe }, ...(args[0] ? [{ type: 'file', ref: args[0] }] : [])],
      limits: ['reports that the process started, not that the window is visible', 'only allow-listed applications can be launched'],
    };
  },
});

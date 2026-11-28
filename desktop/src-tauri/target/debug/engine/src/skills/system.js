import { defineSkill } from '../core/skill.js';
import { resolveInRoots, resolveForWrite } from '../core/sandbox.js';
import { renameSync, copyFileSync, mkdirSync, cpSync, rmSync, statSync, lstatSync } from 'node:fs';
import { dirname, basename, join } from 'node:path';

// ── system.volume_brightness ─────────────────────────────────────────────────
// Windows only. Every change is READ BACK and compared; if anything fails the skill reports failure
// instead of claiming success. (Written for Windows PowerShell 5.1; needs verification on real hardware.)
const AUDIO_PS = (level) => `
$ErrorActionPreference='Stop'
Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices;
[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioEndpointVolume { int f(); int g(); int h(); int i();
  int SetMasterVolumeLevelScalar(float fLevel, Guid pguidEventContext); int j();
  int GetMasterVolumeLevelScalar(out float pfLevel); }
[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice { int Activate(ref Guid id, int clsCtx, int activationParams, out IAudioEndpointVolume aev); }
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator { int f(); int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice endpoint); }
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorComObject { }
public class KestrelAudio {
  static IAudioEndpointVolume Vol() {
    var en = new MMDeviceEnumeratorComObject() as IMMDeviceEnumerator; IMMDevice dev = null;
    Marshal.ThrowExceptionForHR(en.GetDefaultAudioEndpoint(0, 1, out dev));
    IAudioEndpointVolume epv = null; var epvid = typeof(IAudioEndpointVolume).GUID;
    Marshal.ThrowExceptionForHR(dev.Activate(ref epvid, 23, 0, out epv)); return epv; }
  public static float Set(float v) { var e = Vol(); Marshal.ThrowExceptionForHR(e.SetMasterVolumeLevelScalar(v, Guid.Empty)); float r; Marshal.ThrowExceptionForHR(e.GetMasterVolumeLevelScalar(out r)); return r; }
}
'@
[int][math]::Round([KestrelAudio]::Set(${Number(level) / 100}) * 100)`;
const BRIGHT_PS = (level) => `
$ErrorActionPreference='Stop'
$m = Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightnessMethods | Select-Object -First 1
if (-not $m) { throw 'no controllable display found (desktop monitors usually cannot be dimmed this way)' }
Invoke-CimMethod -InputObject $m -MethodName WmiSetBrightness -Arguments @{Timeout=1; Brightness=${Number(level)}} | Out-Null
(Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightness | Select-Object -First 1).CurrentBrightness`;

export const systemVolumeBrightness = defineSkill({
  name: 'system.volume_brightness', pack: 'core', tier: 'ask', sideEffects: 'process', timeoutMs: 20_000,
  description: 'Set the system volume (0-100) and/or screen brightness (0-100) on Windows. Verifies the result.',
  inputSchema: { type: 'object', properties: {
    volume: { type: 'integer', minimum: 0, maximum: 100, description: 'Master volume level' },
    brightness: { type: 'integer', minimum: 0, maximum: 100, description: 'Screen brightness (laptop displays)' } } },
  async run({ volume, brightness }, ctx) {
    if ((ctx.platform ?? process.platform) !== 'win32') throw new Error('volume/brightness control is available on Windows only');
    if (volume === undefined && brightness === undefined) throw new Error('provide volume and/or brightness');
    const run = async (script) => {
      const r = await ctx.exec('powershell', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script], { timeoutMs: 15_000 });
      if (r.code !== 0) throw new Error(r.stderr.trim().split('\n')[0] || 'powershell failed');
      const n = Number(r.stdout.trim().split(/\r?\n/).at(-1));
      if (!Number.isFinite(n)) throw new Error('could not read the value back from Windows');
      return n;
    };
    const applied = [];
    if (volume !== undefined) { const got = await run(AUDIO_PS(volume)); if (Math.abs(got - volume) > 2) throw new Error(`volume read back as ${got}, expected ${volume}`); applied.push({ setting: 'volume', requested: volume, verified: got }); }
    if (brightness !== undefined) { const got = await run(BRIGHT_PS(brightness)); if (Math.abs(got - brightness) > 3) throw new Error(`brightness read back as ${got}, expected ${brightness}`); applied.push({ setting: 'brightness', requested: brightness, verified: got }); }
    return { result: { applied }, evidence: applied.map((a) => ({ type: 'system', ref: `${a.setting}=${a.verified}` })), limits: ['values were read back from Windows after setting'] };
  },
});

// ── files.open_move ──────────────────────────────────────────────────────────
export const filesOpenMove = defineSkill({
  name: 'files.open_move', pack: 'core', tier: 'ask', sideEffects: 'fs-write',
  description: 'Move or copy a file or folder to another location inside the allowed folders. Creates missing destination folders. Refuses to overwrite unless overwrite=true. Shows exact paths before acting.',
  inputSchema: { type: 'object', required: ['source', 'destination'], properties: {
    source: { type: 'string', description: 'Existing file or folder inside an allowed folder' },
    destination: { type: 'string', description: 'Target path inside an allowed folder. If it is an existing folder, the item is placed inside it' },
    operation: { type: 'string', enum: ['move', 'copy'], default: 'move' },
    overwrite: { type: 'boolean', default: false } } },
  async run({ source, destination, operation, overwrite }, ctx) {
    const opts = ctx.sandboxOpts;
    const src = resolveInRoots(source, ctx.roots, opts);
    if (ctx.roots.some((r) => { try { return resolveInRoots(r, ctx.roots, { allowProtected: true }) === src; } catch { return false; } })) throw new Error('refusing to move or copy an entire allowed folder');
    let target = resolveForWrite(destination, ctx.roots, opts);
    if (target.exists && !target.isSymlink && statSync(target.full).isDirectory()) target = resolveForWrite(join(target.full, basename(src)), ctx.roots, opts);
    if (target.isSymlink) throw new Error('destination is a symbolic link; refusing to write through it');
    if (target.full === src) throw new Error('source and destination are the same');
    if (target.full.startsWith(src + (process.platform === 'win32' ? '\\' : '/'))) throw new Error('cannot move or copy a folder into itself');
    if (target.exists && !overwrite) throw new Error('destination already exists; pass overwrite=true to replace it');
    mkdirSync(dirname(target.full), { recursive: true });
    const isDir = lstatSync(src).isDirectory();
    if (operation === 'copy') {
      if (isDir) cpSync(src, target.full, { recursive: true, force: !!overwrite, errorOnExist: !overwrite });
      else copyFileSync(src, target.full);
    } else {
      try { renameSync(src, target.full); } catch (e) {
        if (e.code !== 'EXDEV') throw e; // different drive: copy then remove
        cpSync(src, target.full, { recursive: true, force: !!overwrite, errorOnExist: !overwrite }); rmSync(src, { recursive: true });
      }
    }
    return { result: { operation, source: src, destination: target.full, overwrote: target.exists, kind: isDir ? 'folder' : 'file' },
      evidence: [{ type: 'fs', ref: src }, { type: 'fs', ref: target.full }],
      limits: ['no undo is provided; the previous destination (if overwritten) is gone', 'symbolic links inside copied folders are copied as links'] };
  },
});

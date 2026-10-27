import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createAssistant } from '../src/app.js';

export function tmp() {
  const dir = mkdtempSync(join(tmpdir(), 'kestrel-'));
  return { dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}
export function makeApp(over = {}) {
  const t = tmp();
  const dd = over.dataDir ?? join(t.dir, 'data');
  const app = createAssistant({ dataDir: dd, roots: [t.dir], ...over, dataDir: dd });
  return { ...app, dir: t.dir, dataDir: dd, cleanup: () => { app.close(); t.cleanup(); } };
}

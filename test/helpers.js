import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createAssistant } from '../src/app.js';

export function tmp() {
  const dir = mkdtempSync(join(tmpdir(), 'kestrel-'));
  return { dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}
export function makeApp(over = {}) {
  const t = tmp();
  const dataDir = over.dataDir ?? join(t.dir, 'data');
  mkdirSync(dataDir, { recursive: true });
  const app = createAssistant({ dataDir, roots: [t.dir], ...over });
  return { ...app, dir: t.dir, dataDir, cleanup: () => { app.close(); t.cleanup(); } };
}

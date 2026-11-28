import { join } from 'node:path';
import { homedir } from 'node:os';
import { Policy } from './core/permissions.js';
import { Registry } from './core/registry.js';
import { AuditLog } from './core/audit.js';
import { MemoryStore } from './core/memory.js';
import { exec, launchDetached } from './core/exec.js';
import { ALL_SKILLS } from './skills/index.js';

/** Wire everything together. All side-effecting dependencies are injectable for tests. */
export function createAssistant({ dataDir, config = null, roots = [homedir()], approver = null, clock = () => Date.now(), execImpl = exec, launchImpl = launchDetached, platform, extraApps = {} } = {}) {
  const audit = new AuditLog(join(dataDir, 'audit.jsonl'));
  const memory = new MemoryStore(join(dataDir, 'memory.db'), { clock });
  const policy = new Policy({
    enabledSkills: config?.skills?.enabled ?? null,
    autoApprove: config?.skills?.autoApprove ?? [],
    unlockedBlocked: config?.skills?.unlockedBlocked ?? [],
    strictness: config?.policy?.strictness ?? 'balanced',
    privacyMode: config?.privacy?.mode ?? 'hybrid',
    approver,
  });
  const ctx = { memory, exec: execImpl, launch: launchImpl, roots, clock, platform, extraApps, sandboxOpts: { protectedPaths: [dataDir] } };
  const registry = new Registry({ policy, audit, ctx });
  registry.register(...ALL_SKILLS);
  return { registry, audit, memory, policy, ctx, close: () => memory.close() };
}

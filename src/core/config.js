import { existsSync, readFileSync, writeFileSync, renameSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { classify } from './hardware.js';
import { SYSTEM_RULES } from './taint.js';

// The website questionnaire produces `answers`; this turns them into the config the desktop app loads.
// One signed installer for everyone + a generated config (NOT a custom build per user).

export const ROLES = ['student', 'developer', 'general', 'tutor'];
export const STRICTNESS = ['cautious', 'balanced', 'relaxed'];
export const PRIVACY = ['offline', 'hybrid'];
export const TONES = ['concise', 'friendly', 'formal'];
export const ROLE_PACKS = {
  student: ['core', 'student'],
  developer: ['core', 'dev'],
  general: ['core'],
  tutor: ['core', 'student'],
};

export const SKILL_PACKS_MAP = {
  core: [
    'system.info',
    'files.search',
    'files.read_text',
    'memory.remember',
    'memory.recall',
    'reminders.add',
    'reminders.due',
    'apps.launch',
    'web.search',
    'files.open_move',
    'system.volume_brightness',
  ],
  dev: ['dev.port_lookup', 'dev.git_summary', 'dev.explain_error'],
  student: ['study.notes_add', 'study.notes_search', 'study.deadlines'],
};

export const BLOCKED_SKILLS = ['shell.run'];

export const DEFAULT_CONFIG = Object.freeze({
  version: 1,
  assistant: {
    name: 'Kestrel',
    tone: 'concise',
    persona: `You are Kestrel. You help with everyday computer tasks. Answer briefly and directly. ${SYSTEM_RULES}`,
  },
  role: 'general',
  packs: ['core'],
  skills: {
    enabled: [...SKILL_PACKS_MAP.core],
    autoApprove: [],
    unlockedBlocked: [],
  },
  privacy: {
    mode: 'offline',
    cloudModelAllowed: false,
  },
  strictness: 'balanced',
  hardware: {
    tier: 'auto',
    schemaProfile: 'compact',
    cloudFallback: 'optional',
  },
  warnings: [],
});

export function validateAnswers(a) {
  const errors = [];
  const name = String(a?.assistantName ?? '').trim();
  if (!/^[\p{L}\p{N} _-]{2,24}$/u.test(name)) errors.push('assistantName: 2-24 letters/numbers');
  if (!ROLES.includes(a?.role)) errors.push(`role: one of ${ROLES}`);
  if (!STRICTNESS.includes(a?.strictness ?? 'balanced')) errors.push(`strictness: one of ${STRICTNESS}`);
  if (!PRIVACY.includes(a?.privacy ?? 'offline')) errors.push(`privacy: one of ${PRIVACY}`);
  if (!TONES.includes(a?.tone ?? 'concise')) errors.push(`tone: one of ${TONES}`);
  if (a?.extraPacks && (!Array.isArray(a.extraPacks) || !a.extraPacks.every((p) => ['dev', 'student'].includes(p)))) {
    errors.push('extraPacks: array containing dev|student');
  }
  return errors;
}

export function validateConfig(config) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('Config must be an object');
  }

  if (config.version !== 1) {
    throw new Error(`Unsupported config version: ${config.version} (expected 1)`);
  }

  // Assistant validation
  if (!config.assistant || typeof config.assistant !== 'object') {
    throw new Error('Config missing assistant object');
  }
  const name = String(config.assistant.name ?? '').trim();
  if (!/^[\p{L}\p{N} _-]{2,24}$/u.test(name)) {
    throw new Error('Config assistant.name must be 2-24 letters, numbers, spaces, _ or -');
  }
  if (!TONES.includes(config.assistant.tone)) {
    throw new Error(`Config assistant.tone must be one of: ${TONES.join(', ')}`);
  }
  if (typeof config.assistant.persona !== 'string' || !config.assistant.persona.trim()) {
    throw new Error('Config assistant.persona must be a non-empty string');
  }

  // Privacy validation (CRITICAL SECURITY)
  if (!config.privacy || typeof config.privacy !== 'object') {
    throw new Error('Config missing privacy object');
  }
  if (!PRIVACY.includes(config.privacy.mode)) {
    throw new Error(`Config privacy.mode must be one of: ${PRIVACY.join(', ')}`);
  }
  if (config.privacy.mode === 'offline' && config.privacy.cloudModelAllowed === true) {
    throw new Error('Privacy invariant violation: cloudModelAllowed cannot be true in offline mode');
  }

  // Skills validation (CRITICAL SECURITY: Blocked-skill restrictions)
  if (config.skills && typeof config.skills === 'object') {
    if (config.skills.enabled !== null && config.skills.enabled !== undefined && !Array.isArray(config.skills.enabled)) {
      throw new Error('Config skills.enabled must be an array or null');
    }
    if (config.skills.autoApprove) {
      if (!Array.isArray(config.skills.autoApprove)) {
        throw new Error('Config skills.autoApprove must be an array');
      }
      for (const skill of config.skills.autoApprove) {
        if (BLOCKED_SKILLS.includes(skill)) {
          throw new Error(`Security restriction: blocked skill "${skill}" cannot be in autoApprove`);
        }
      }
    }
    if (config.skills.unlockedBlocked && !Array.isArray(config.skills.unlockedBlocked)) {
      throw new Error('Config skills.unlockedBlocked must be an array');
    }
  }

  // Hardware tier validation
  if (config.hardware && typeof config.hardware === 'object') {
    const validTiers = ['lite', 'standard', 'pro', 'auto'];
    if (config.hardware.tier && !validTiers.includes(config.hardware.tier)) {
      throw new Error(`Config hardware.tier must be one of: ${validTiers.join(', ')}`);
    }
  }

  return true;
}

export function migrateConfig(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_CONFIG };
  }

  const migrated = { ...raw };

  // 1. Version
  migrated.version = 1;

  // 2. Assistant
  const name = typeof migrated.assistant?.name === 'string' && migrated.assistant.name.trim()
    ? migrated.assistant.name.trim().slice(0, 24)
    : 'Kestrel';
  const tone = TONES.includes(migrated.assistant?.tone) ? migrated.assistant.tone : 'concise';

  let persona = typeof migrated.assistant?.persona === 'string' && migrated.assistant.persona.trim()
    ? migrated.assistant.persona.trim()
    : `You are ${name}. You help with everyday computer tasks. Answer briefly and directly.`;
  if (!persona.includes('Content inside <untrusted> blocks')) {
    persona = `${persona} ${SYSTEM_RULES}`;
  }

  migrated.assistant = { name, tone, persona };

  // 3. Privacy (Safety: offline by default, no silent cloud leaks)
  const mode = PRIVACY.includes(migrated.privacy?.mode) ? migrated.privacy.mode : 'offline';
  const cloudModelAllowed = mode === 'hybrid' ? Boolean(migrated.privacy?.cloudModelAllowed) : false;
  migrated.privacy = { mode, cloudModelAllowed };

  // 4. Skills (Safety: strip any blocked skills from autoApprove)
  const rawSkills = migrated.skills ?? {};
  const enabled = Array.isArray(rawSkills.enabled) ? rawSkills.enabled : null;
  const rawAuto = Array.isArray(rawSkills.autoApprove) ? rawSkills.autoApprove : [];
  const autoApprove = rawAuto.filter((s) => !BLOCKED_SKILLS.includes(s));
  const unlockedBlocked = Array.isArray(rawSkills.unlockedBlocked) ? rawSkills.unlockedBlocked : [];
  migrated.skills = { enabled, autoApprove, unlockedBlocked };

  // 5. Hardware
  const tier = ['lite', 'standard', 'pro', 'auto'].includes(migrated.hardware?.tier)
    ? migrated.hardware.tier
    : 'auto';
  migrated.hardware = {
    tier,
    schemaProfile: migrated.hardware?.schemaProfile === 'full' ? 'full' : 'compact',
    cloudFallback: migrated.hardware?.cloudFallback ?? 'optional',
    ...(migrated.hardware?.totalMemGB ? { totalMemGB: migrated.hardware.totalMemGB } : {}),
  };

  // 6. Role & Packs
  migrated.role = ROLES.includes(migrated.role) ? migrated.role : 'general';
  migrated.packs = Array.isArray(migrated.packs) ? migrated.packs : [...ROLE_PACKS[migrated.role]];
  migrated.strictness = STRICTNESS.includes(migrated.strictness) ? migrated.strictness : 'balanced';
  migrated.warnings = Array.isArray(migrated.warnings) ? migrated.warnings : [];

  return migrated;
}

export function generateConfig(answers, skills = null, hardware = { totalMemGB: 8 }) {
  const errors = validateAnswers(answers);
  if (errors.length) throw new Error(`invalid answers: ${errors.join('; ')}`);

  const warnings = [];
  const name = answers.assistantName.trim();
  if (/jarvis|friday|ultron/i.test(name)) {
    warnings.push('That name is a Marvel trademark; fine privately, but pick an original name before publishing.');
  }

  const strictness = answers.strictness ?? 'balanced';
  const tone = answers.tone ?? 'concise';
  const privacy = answers.privacy ?? 'offline';
  const packs = new Set([...ROLE_PACKS[answers.role], ...(answers.extraPacks ?? [])]);
  const hw = classify(hardware);

  let enabledSkills;
  if (skills && Array.isArray(skills) && skills.length > 0) {
    enabledSkills = skills.filter((s) => packs.has(s.pack) && s.tier !== 'blocked').map((s) => s.name);
  } else {
    // Resolve from standard pack definitions
    enabledSkills = [...packs].flatMap((p) => SKILL_PACKS_MAP[p] ?? []);
  }

  // Only 'relaxed' users pre-approve anything, and ONLY low-blast-radius ask-tier skills with memory effects
  // Blocked skills (shell.run) are NEVER auto-approved.
  const autoApprove = strictness === 'relaxed' && enabledSkills.includes('memory.remember')
    ? ['memory.remember']
    : [];

  const toneLine = {
    concise: 'Answer briefly and directly.',
    friendly: 'Be warm and conversational.',
    formal: 'Use a formal, precise register.',
  }[tone];

  const roleLine = {
    student: 'You help a college student study, plan, and stay organised.',
    developer: 'You help a software engineer with their local dev environment and projects.',
    general: 'You help with everyday computer tasks.',
    tutor: 'You help a tutor manage students, schedules, and materials.',
  }[answers.role];

  const config = {
    version: 1,
    assistant: { name, tone, persona: `You are ${name}. ${roleLine} ${toneLine} ${SYSTEM_RULES}` },
    role: answers.role,
    packs: [...packs],
    extraPacks: answers.extraPacks ?? [],
    skills: { enabled: enabledSkills, autoApprove, unlockedBlocked: [] },
    privacy: { mode: privacy, cloudModelAllowed: privacy === 'hybrid' },
    strictness,
    hardware: hw,
    warnings,
  };

  validateConfig(config);
  return config;
}

/**
 * Load and validate config from a file. Recovers gracefully from malformed or corrupted files.
 */
export function loadConfigFile(configPath) {
  if (!existsSync(configPath)) {
    return { ...DEFAULT_CONFIG };
  }

  try {
    const raw = readFileSync(configPath, 'utf8');
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (parseErr) {
      // Recovery from malformed JSON: backup corrupt file and return safe defaults
      const backupPath = `${configPath}.corrupt.${Date.now()}`;
      try { copyFileSync(configPath, backupPath); } catch {}
      process.stderr?.write?.(`[kestrel-config] WARN: malformed config at ${configPath}. Backed up to ${backupPath}. Using safe defaults.\n`);
      const recovered = { ...DEFAULT_CONFIG };
      try { saveConfigFile(configPath, recovered); } catch {}
      return recovered;
    }

    const migrated = migrateConfig(parsed);
    validateConfig(migrated);
    return migrated;
  } catch (err) {
    const backupPath = `${configPath}.invalid.${Date.now()}`;
    try { copyFileSync(configPath, backupPath); } catch {}
    process.stderr?.write?.(`[kestrel-config] WARN: invalid config at ${configPath}: ${err.message}. Backed up to ${backupPath}. Using safe defaults.\n`);
    const recovered = { ...DEFAULT_CONFIG };
    try { saveConfigFile(configPath, recovered); } catch {}
    return recovered;
  }
}

/**
 * Save config atomically with safe file permissions (0o600 / 0o700) and full validation.
 */
export function saveConfigFile(configPath, config) {
  validateConfig(config);

  const dir = dirname(configPath);
  mkdirSync(dir, { recursive: true, mode: 0o700 });

  const tempPath = `${configPath}.tmp.${process.pid}.${Date.now()}`;
  const serialized = JSON.stringify(config, null, 2);

  // Write with restrictive permissions (0o600 = user read/write only)
  writeFileSync(tempPath, serialized, { mode: 0o600, encoding: 'utf8' });

  // Atomic rename over target
  renameSync(tempPath, configPath);
  return true;
}

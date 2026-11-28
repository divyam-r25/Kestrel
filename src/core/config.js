import { classify } from './hardware.js';
import { SYSTEM_RULES } from './taint.js';

// The website questionnaire produces `answers`; this turns them into the config the desktop app loads.
// One signed installer for everyone + a generated config (NOT a custom build per user).
// This file is the single source of truth: the website uses a byte-identical copy (npm run sync:website).
//
// Security: a generated/downloaded config can NEVER grant power. autoApprove and unlockedBlocked are always
// empty here and are ignored by the desktop service when they appear in a downloaded file.

export const ROLES = ['student', 'developer', 'general', 'tutor'];
export const STRICTNESS = ['cautious', 'balanced', 'relaxed'];
export const PRIVACY = ['offline', 'hybrid'];
export const TONES = ['concise', 'friendly', 'formal'];
const EXTRA_PACKS = ['dev', 'student'];
const ROLE_PACKS = { student: ['core', 'student'], developer: ['core', 'dev'], general: ['core'], tutor: ['core', 'student'] };
export const NAME_RE = /^[\p{L}\p{N} _-]{2,24}$/u;

export function validateAnswers(a) {
  const errors = [];
  if (a === null || typeof a !== 'object' || Array.isArray(a)) return ['answers: expected an object'];
  const name = String(a.assistantName ?? '').trim();
  if (!NAME_RE.test(name)) errors.push('assistantName: 2-24 letters/numbers');
  if (!ROLES.includes(a.role)) errors.push(`role: one of ${ROLES}`);
  if (!STRICTNESS.includes(a.strictness ?? 'balanced')) errors.push(`strictness: one of ${STRICTNESS}`);
  if (!PRIVACY.includes(a.privacy ?? 'offline')) errors.push(`privacy: one of ${PRIVACY}`);
  if (!TONES.includes(a.tone ?? 'concise')) errors.push(`tone: one of ${TONES}`);
  if (a.extraPacks !== undefined && !(Array.isArray(a.extraPacks) && a.extraPacks.length <= 2 && a.extraPacks.every((p) => EXTRA_PACKS.includes(p)))) errors.push(`extraPacks: array of ${EXTRA_PACKS}`);
  return errors;
}

export function buildPersona({ name, role, tone }) {
  const toneLine = { concise: 'Answer briefly and directly.', friendly: 'Be warm and conversational.', formal: 'Use a formal, precise register.' }[tone] ?? '';
  const roleLine = { student: 'You help a college student study, plan, and stay organised.', developer: 'You help a software engineer with their local dev environment and projects.', general: 'You help with everyday computer tasks.', tutor: 'You help a tutor manage students, schedules, and materials.' }[role] ?? '';
  return `You are ${name}. ${roleLine} ${toneLine} ${SYSTEM_RULES}`;
}

/** @param hardware optional {totalMemGB,cpuCores,vramGB}; when omitted the desktop app detects it on first run. */
export function generateConfig(answers, skills, hardware = null) {
  const errors = validateAnswers(answers);
  if (errors.length) throw new Error(`invalid answers: ${errors.join('; ')}`);

  const warnings = [];
  const name = answers.assistantName.trim();
  if (/jarvis|friday|ultron/i.test(name)) warnings.push('That name is a Marvel trademark; fine privately, but pick an original name before publishing.');

  const strictness = answers.strictness ?? 'balanced';
  const tone = answers.tone ?? 'concise';
  const privacy = answers.privacy ?? 'offline';
  const packs = new Set([...ROLE_PACKS[answers.role], ...(answers.extraPacks ?? [])]);
  const enabledSkills = skills.filter((s) => packs.has(s.pack) && s.tier !== 'blocked').map((s) => s.name);

  return {
    version: 1,
    assistant: { name, role: answers.role, tone, persona: buildPersona({ name, role: answers.role, tone }) },
    packs: [...packs],
    skills: { enabled: enabledSkills, autoApprove: [], unlockedBlocked: [] },
    privacy: { mode: privacy, cloudModelAllowed: privacy === 'hybrid' },
    policy: { strictness },
    hardware: hardware ? classify(hardware) : { autoDetect: true },
    warnings,
  };
}

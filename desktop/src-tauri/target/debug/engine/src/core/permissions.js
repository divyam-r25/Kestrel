// Permission policy. Fail-closed: if approval is needed and no approver exists, the call is denied.
//
// Rules (first match wins):
//  1. skill not enabled in config                                      -> deny
//  2. network skill while privacy mode is "offline"                    -> deny
//  3. tier=blocked: needs explicit unlock AND per-call approval
//  4. session tainted (untrusted content in context) + side effects    -> ALWAYS ask (auto-approve ignored)
//  5. strictness "cautious": any skill with side effects or network    -> ask, even in a clean session
//  6. tier=ask: auto-approved only if the user whitelisted it (or strictness "relaxed" and the
//     skill is low blast radius: memory/process, never fs-write) AND the session is clean; else ask
//  7. tier=safe: allow
export class Policy {
  constructor({ enabledSkills = null, autoApprove = [], unlockedBlocked = [], approver = null, strictness = 'balanced', privacyMode = 'hybrid' } = {}) {
    this.enabled = enabledSkills ? new Set(enabledSkills) : null;
    this.autoApprove = new Set(autoApprove);
    this.unlocked = new Set(unlockedBlocked);
    this.approver = approver;
    this.strictness = strictness;
    this.privacyMode = privacyMode;
  }

  isEnabled(name) { return this.enabled === null || this.enabled.has(name); }
  setPrivacyMode(mode) { this.privacyMode = mode; }
  setStrictness(s) { this.strictness = s; }

  async #ask(skill, args, session, reason) {
    if (!this.approver) return { allow: false, reason: `${reason}; no approver available (fail-closed)`, prompted: false };
    let approved = false;
    try { approved = await this.approver({ skill: skill.name, tier: skill.tier, args, reason, tainted: session.tainted, sources: [...session.sources], sessionId: session.id }); } catch { approved = false; }
    return approved
      ? { allow: true, reason: `${reason}; approved by user`, prompted: true }
      : { allow: false, reason: `${reason}; user declined`, prompted: true };
  }

  async decide(skill, args, session) {
    if (!this.isEnabled(skill.name)) return { allow: false, reason: 'skill not enabled', prompted: false };
    if (skill.network && this.privacyMode === 'offline') return { allow: false, reason: 'offline privacy mode blocks skills that use the network', prompted: false };

    if (skill.tier === 'blocked') {
      if (!this.unlocked.has(skill.name)) return { allow: false, reason: 'blocked tier and not unlocked', prompted: false };
      return this.#ask(skill, args, session, 'blocked-tier skill unlocked, per-call approval required');
    }

    const risky = skill.sideEffects !== 'none' || skill.network;
    if (session.tainted && risky) {
      return this.#ask(skill, args, session, `untrusted content in context (${session.sources.join(', ')}) and skill has side effects`);
    }
    if (this.strictness === 'cautious' && risky) return this.#ask(skill, args, session, 'cautious mode: actions with side effects need approval');

    if (skill.tier === 'ask') {
      const relaxedOk = this.strictness === 'relaxed' && ['memory', 'process'].includes(skill.sideEffects) && !skill.network;
      if ((this.autoApprove.has(skill.name) || relaxedOk) && !session.tainted) return { allow: true, reason: 'auto-approved by user settings, clean session', prompted: false };
      return this.#ask(skill, args, session, 'ask-tier skill');
    }
    return { allow: true, reason: 'safe tier', prompted: false };
  }
}

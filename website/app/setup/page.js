'use client';
import { useState } from 'react';
import Link from 'next/link';

const STEPS = [
  { id: 'name', label: 'Name your assistant' },
  { id: 'role', label: 'Your role' },
  { id: 'packs', label: 'Skill packs' },
  { id: 'tone', label: 'Tone & style' },
  { id: 'privacy', label: 'Privacy mode' },
  { id: 'strictness', label: 'Approval level' },
  { id: 'done', label: 'Your config' },
];

const ROLES = [
  { value: 'student', label: 'Student', icon: '🎓', desc: 'Notes, deadlines, file search, study help', defaultExtra: ['student'] },
  { value: 'developer', label: 'Developer', icon: '💻', desc: 'Git summaries, port checks, error explanation', defaultExtra: ['dev'] },
  { value: 'general', label: 'General', icon: '🏠', desc: 'Everyday tasks, reminders, file management', defaultExtra: [] },
  { value: 'tutor', label: 'Tutor', icon: '📖', desc: 'Student management, schedules, materials', defaultExtra: ['student'] },
];

import { validateAnswers as sharedValidateAnswers, generateConfig as clientGenerateConfig, AVAILABLE_EXTRA_PACKS } from '@/lib/config';

function validateAnswers(a) {
  const errList = sharedValidateAnswers(a);
  const errors = {};
  for (const err of errList) {
    const [field, msg] = err.split(': ');
    errors[field] = msg || err;
  }
  return errors;
}

export default function SetupPage() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({
    assistantName: '',
    role: '',
    extraPacks: [],
    tone: 'concise',
    privacy: 'offline',
    strictness: 'balanced',
  });
  const [errors, setErrors] = useState({});
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(false);

  const set = (key, val) => setAnswers((a) => ({ ...a, [key]: val }));

  const toggleExtraPack = (packId) => {
    setAnswers((prev) => {
      const exists = prev.extraPacks.includes(packId);
      const updated = exists
        ? prev.extraPacks.filter((p) => p !== packId)
        : [...prev.extraPacks, packId];
      return { ...prev, extraPacks: updated };
    });
  };

  const handleRoleSelect = (roleValue) => {
    const roleDef = ROLES.find((r) => r.value === roleValue);
    setAnswers((prev) => ({
      ...prev,
      role: roleValue,
      extraPacks: roleDef ? [...roleDef.defaultExtra] : [],
    }));
  };

  const next = async () => {
    const errs = validateAnswers(answers);
    const relevantKeys = {
      0: ['assistantName'],
      1: ['role'],
      2: [], // packs step: always valid
      3: ['tone'],
      4: ['privacy'],
      5: ['strictness'],
    }[step] ?? [];

    const stepErrs = Object.fromEntries(
      Object.entries(errs).filter(([k]) => relevantKeys.includes(k))
    );
    setErrors(stepErrs);
    if (Object.keys(stepErrs).length) return;

    if (step === 5) {
      setLoading(true);
      try {
        // Try requesting server-side validation first
        const res = await fetch('/api/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(answers),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.ok && data.config) {
            setConfig(data.config);
            setStep(6);
            setLoading(false);
            return;
          }
        }
      } catch {}

      // Fallback to client generator if offline
      const cfg = clientGenerateConfig(answers);
      setConfig(cfg);
      setStep(6);
      setLoading(false);
    } else {
      setStep((s) => s + 1);
    }
  };

  const downloadConfig = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'config.json';
    a.click();
  };

  return (
    <div style={{ minHeight: '100vh', paddingTop: '6rem', paddingBottom: '4rem' }}>
      <nav className="navbar">
        <div className="container">
          <div className="navbar-inner">
            <Link href="/" className="logo">
              <span className="logo-icon">🦅</span>
              <span className="logo-text">Kestrel</span>
            </Link>
          </div>
        </div>
      </nav>

      <div className="container">
        <div className="questionnaire">
          {/* Progress */}
          <div className="q-progress" style={{ marginBottom: '2.5rem' }}>
            {STEPS.slice(0, -1).map((s, i) => (
              <div key={s.id} className={`q-progress-dot${i <= step - 1 ? ' done' : ''}`} />
            ))}
          </div>

          {step < 6 && (
            <div style={{ marginBottom: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Step {step + 1} of {STEPS.length - 1} — {STEPS[step].label}
            </div>
          )}

          {/* Step 0: Name */}
          {step === 0 && (
            <div className="animate-fade-up">
              <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Name your assistant</h1>
              <p>Choose a name that feels natural to you. Avoid trademarked names like Jarvis or Friday.</p>
              <div className="form-group">
                <label className="form-label" htmlFor="assistant-name">Assistant name</label>
                <input
                  id="assistant-name"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Nova, Aria, Kai..."
                  value={answers.assistantName}
                  onChange={(e) => set('assistantName', e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && next()}
                  maxLength={24}
                />
                {errors.assistantName && <div className="form-error">{errors.assistantName}</div>}
              </div>
            </div>
          )}

          {/* Step 1: Role */}
          {step === 1 && (
            <div className="animate-fade-up">
              <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>What best describes your primary role?</h1>
              <p>This configures the default skill packs and assistant persona.</p>
              <div className="radio-group">
                {ROLES.map((r) => (
                  <label key={r.value} className="radio-card" htmlFor={`role-${r.value}`}>
                    <input
                      id={`role-${r.value}`}
                      type="radio"
                      name="role"
                      value={r.value}
                      checked={answers.role === r.value}
                      onChange={() => handleRoleSelect(r.value)}
                    />
                    <div className="radio-label">
                      <span className="radio-icon">{r.icon}</span>
                      <strong>{r.label}</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.desc}</span>
                    </div>
                  </label>
                ))}
              </div>
              {errors.role && <div className="form-error" style={{ marginTop: '0.5rem' }}>{errors.role}</div>}
            </div>
          )}

          {/* Step 2: Skill Packs */}
          {step === 2 && (
            <div className="animate-fade-up">
              <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Choose your skill packs</h1>
              <p>The Core Pack is always enabled. Enable additional packs as needed:</p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
                <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: '0.75rem', padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span style={{ fontSize: '1.5rem' }}>📦</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <strong>Core Pack</strong>
                      <span className="badge badge-safe">Always Enabled</span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      Files search & read, SQLite memory, reminders, app launcher, web search.
                    </div>
                  </div>
                </div>

                {AVAILABLE_EXTRA_PACKS.map((pack) => {
                  const checked = answers.extraPacks.includes(pack.id);
                  return (
                    <label
                      key={pack.id}
                      style={{
                        background: checked ? 'rgba(99,102,241,0.08)' : 'var(--surface-2)',
                        border: checked ? '1px solid var(--accent-primary)' : '1px solid var(--border)',
                        borderRadius: '0.75rem',
                        padding: '1rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleExtraPack(pack.id)}
                        style={{ width: '18px', height: '18px', accentColor: 'var(--accent-primary)' }}
                      />
                      <span style={{ fontSize: '1.5rem' }}>{pack.icon}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600 }}>{pack.label}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                          {pack.desc}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 3: Tone */}
          {step === 3 && (
            <div className="animate-fade-up">
              <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>How should {answers.assistantName || 'it'} communicate?</h1>
              <p>This sets the assistant communication tone and prompt style.</p>
              <div className="radio-group">
                {TONES.map((t) => (
                  <label key={t.value} className="radio-card" htmlFor={`tone-${t.value}`}>
                    <input
                      id={`tone-${t.value}`}
                      type="radio"
                      name="tone"
                      value={t.value}
                      checked={answers.tone === t.value}
                      onChange={() => set('tone', t.value)}
                    />
                    <div className="radio-label">
                      <span className="radio-icon">{t.icon}</span>
                      <strong>{t.label}</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.desc}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Step 4: Privacy */}
          {step === 4 && (
            <div className="animate-fade-up">
              <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Privacy mode</h1>
              <p>Choose your network boundary. In local-only mode, no prompts or data leave your machine.</p>
              <div className="radio-group" style={{ gridTemplateColumns: '1fr 1fr' }}>
                {PRIVACY.map((p) => (
                  <label key={p.value} className="radio-card" htmlFor={`privacy-${p.value}`}>
                    <input
                      id={`privacy-${p.value}`}
                      type="radio"
                      name="privacy"
                      value={p.value}
                      checked={answers.privacy === p.value}
                      onChange={() => set('privacy', p.value)}
                    />
                    <div className="radio-label">
                      <span className="radio-icon">{p.icon}</span>
                      <strong>{p.label}</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.desc}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Step 5: Strictness */}
          {step === 5 && (
            <div className="animate-fade-up">
              <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Approval level</h1>
              <p>How often should Kestrel prompt for confirmation before acting? Fail-closed rules always apply.</p>
              <div className="radio-group">
                {STRICTNESS.map((s) => (
                  <label key={s.value} className="radio-card" htmlFor={`strict-${s.value}`}>
                    <input
                      id={`strict-${s.value}`}
                      type="radio"
                      name="strictness"
                      value={s.value}
                      checked={answers.strictness === s.value}
                      onChange={() => set('strictness', s.value)}
                    />
                    <div className="radio-label">
                      <span className="radio-icon">{s.icon}</span>
                      <strong>{s.label}</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.desc}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Step 6: Done */}
          {step === 6 && config && (
            <div className="animate-fade-up">
              <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🎉</div>
                <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Your configuration is ready</h1>
                <p>Download <strong>config.json</strong> and place it in your <code>%USERPROFILE%\.kestrel</code> directory.</p>
                {config.warnings?.length > 0 && (
                  <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '0.75rem', padding: '1rem', margin: '1rem 0', textAlign: 'left' }}>
                    <strong style={{ color: 'var(--accent-warn)' }}>⚠️ Note</strong>
                    <ul style={{ margin: '0.5rem 0 0', paddingLeft: '1.25rem' }}>
                      {config.warnings.map((w, i) => (
                        <li key={i} style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <div className="terminal" style={{ marginBottom: '1.5rem' }}>
                <div className="terminal-header">
                  <span className="t-dot t-red" /><span className="t-dot t-yellow" /><span className="t-dot t-green" />
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginLeft: '0.5rem' }}>config.json</span>
                </div>
                <div className="terminal-body" style={{ maxHeight: '300px', overflow: 'auto' }}>
                  <pre style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                    {JSON.stringify(config, null, 2)}
                  </pre>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <button className="btn btn-primary" onClick={downloadConfig} id="btn-download-config">
                  ⬇️ Download config.json
                </button>
                <Link href="/download" className="btn btn-secondary" id="btn-go-download">
                  Continue to download installer →
                </Link>
              </div>
            </div>
          )}

          {/* Navigation */}
          {step < 6 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2.5rem' }}>
              {step > 0 ? (
                <button className="btn btn-secondary" onClick={() => setStep((s) => s - 1)}>
                  ← Back
                </button>
              ) : (
                <div />
              )}
              <button className="btn btn-primary" onClick={next} id={`btn-next-step-${step}`} disabled={loading}>
                {loading ? 'Validating...' : step === 5 ? '✨ Generate configuration' : 'Next →'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

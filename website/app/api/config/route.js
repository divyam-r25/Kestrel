/**
 * POST /api/config
 * Validates questionnaire answers and returns config.json.
 *
 * Security:
 * - Never returns or accepts secrets, API keys, or power-granting overrides.
 * - Enforces offline mode defaults and prompt injection containment rules.
 */

import { NextResponse } from 'next/server';
import { validateAnswers, generateConfig, validateConfig } from '@/lib/config';

export async function POST(request) {
  try {
    const body = await request.json();
    const errors = validateAnswers(body);
    if (errors.length) {
      return NextResponse.json({ ok: false, errors }, { status: 400 });
    }
    const config = generateConfig(body);
    validateConfig(config);
    return NextResponse.json({ ok: true, config });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 400 });
  }
}

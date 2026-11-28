/**
 * POST /api/config
 * Validates questionnaire answers and returns config.json.
 * Validation and generation come from the ENGINE's own module (copied by `npm run sync:website`),
 * so the website and the desktop app can never disagree. The generated config can never grant power:
 * autoApprove and unlockedBlocked are always empty, and the desktop app ignores them in downloaded files anyway.
 */
import { NextResponse } from 'next/server';
import { validateAnswers, generateConfig } from '../../../lib/engine/config.js';
import { SKILLS } from '../../../lib/skills-manifest.js';

const MAX_BODY_BYTES = 4096;
const noStore = { 'Cache-Control': 'no-store' };

export async function POST(request) {
  let body;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return NextResponse.json({ ok: false, errors: ['request body too large'] }, { status: 413, headers: noStore });
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ ok: false, errors: ['body must be valid JSON'] }, { status: 400, headers: noStore });
  }
  const errors = validateAnswers(body);
  if (errors.length) return NextResponse.json({ ok: false, errors }, { status: 400, headers: noStore });
  return NextResponse.json({ ok: true, config: generateConfig(body, SKILLS) }, { headers: noStore });
}

/**
 * GET /api/releases/latest
 * Returns real release metadata from lib/release.js. While no installer has been published it says so
 * explicitly instead of returning made-up URLs or checksums.
 */
import { NextResponse } from 'next/server';
import { RELEASE } from '../../../../lib/release.js';

export async function GET() {
  const body = RELEASE.available
    ? { available: true, ...RELEASE }
    : { available: false, message: 'The Windows beta has not been published yet.', requirements: RELEASE.requirements };
  return NextResponse.json(body, { headers: { 'Cache-Control': 'no-store' } });
}

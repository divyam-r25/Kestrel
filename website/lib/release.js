// Single source of truth for release metadata used by the download page and /api/releases/latest.
// Nothing here may be invented: the data comes from lib/release-data.js, which only
// scripts/make-release.js writes (it hashes the real installer file). Hand-typed checksums are refused.
import { RELEASE_DATA } from './release-data.js';

export const RELEASE = {
  available: false,
  version: null,
  channel: 'Private beta (not released yet)',
  date: null,
  checksumSHA256: null,
  installerUrl: null,
  releaseNotesUrl: null,
  size: null,
  requirements: 'Windows 10 22H2+ or Windows 11, x64',
  notes: [],
  ...RELEASE_DATA,
};

export function validateRelease(r) {
  if (!r.available) return [];
  const errs = [];
  if (r.checksumSource !== 'release-script') errs.push('checksum must come from scripts/make-release.js, not be typed by hand');
  if (!/^[a-f0-9]{64}$/i.test(r.checksumSHA256 ?? '')) errs.push('checksumSHA256 must be a 64-hex SHA-256');
  if (!/^https:\/\//.test(r.installerUrl ?? '')) errs.push('installerUrl must be https');
  if (!r.version || !r.date) errs.push('version and date are required');
  return errs;
}
const problems = validateRelease(RELEASE);
if (problems.length) throw new Error(`invalid release metadata: ${problems.join('; ')}`);

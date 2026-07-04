import {randomBytes} from 'node:crypto';

/**
 * Lightweight, dependency-free id generator (Crockford base32-ish, sortable
 * enough for created_at-adjacent ordering without pulling in a cuid2 dep).
 * Format: `sf_<26 lowercase alphanumeric chars>`.
 */
export function createId(): string {
  const bytes = randomBytes(16);
  const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz';
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += alphabet[bytes[i]! % alphabet.length];
  }
  return `sf_${out}`;
}

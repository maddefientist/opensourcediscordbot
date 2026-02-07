import { createHash, randomBytes, timingSafeEqual } from 'crypto';

/**
 * Generates a cryptographically secure random salt
 */
export function generateSalt(): string {
  return randomBytes(32).toString('hex');
}

/**
 * Hashes a value with a salt using SHA-256
 * @param value - The value to hash (case-insensitive)
 * @param salt - The salt to use
 */
export function hashWithSalt(value: string, salt: string): string {
  return createHash('sha256')
    .update(value.toLowerCase() + salt)
    .digest('hex');
}

/**
 * Securely compares two strings using constant-time comparison
 * Prevents timing attacks
 */
export function secureCompare(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }

  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');

  try {
    return timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

/**
 * Verifies a captcha answer against stored hash and salt
 * @param input - User's captcha input
 * @param hash - Stored hash of correct answer
 * @param salt - Salt used for hashing
 */
export function verifyCaptcha(input: string, hash: string, salt: string): boolean {
  const inputHash = hashWithSalt(input, salt);
  return secureCompare(inputHash, hash);
}

/**
 * Generates a random alphanumeric code excluding ambiguous characters
 * Excludes: 0, O, I, l, 1 for better readability
 */
export function generateCode(length: number = 6): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789abcdefghjkmnpqrstuvwxyz';
  let code = '';
  const bytes = randomBytes(length);

  for (let i = 0; i < length; i++) {
    code += chars[bytes[i] % chars.length];
  }

  return code;
}

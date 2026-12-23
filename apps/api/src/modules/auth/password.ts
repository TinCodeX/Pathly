import crypto from 'node:crypto';

const SALT_BYTES = 16;
const KEY_LENGTH = 64;

function scryptAsync(
  password: string,
  salt: string,
  keyLength: number,
  options?: crypto.ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const callback = (err: Error | null, derivedKey: Buffer) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(derivedKey);
    };
    if (options) {
      crypto.scrypt(password, salt, keyLength, options, callback);
    } else {
      crypto.scrypt(password, salt, keyLength, callback);
    }
  });
}

/**
 * Hashes a password with Node built-in `scrypt` (random 16-byte salt, 64-byte key).
 * Format matches `packages/database/prisma/seed.ts`: `scrypt$<saltHex>$<derivedHex>`.
 */
export async function hashPassword(plain: string): Promise<string> {
  const salt = crypto.randomBytes(SALT_BYTES).toString('hex');
  const derived = await scryptAsync(plain, salt, KEY_LENGTH);
  return `scrypt$${salt}$${derived.toString('hex')}`;
}

/**
 * Constant-time verification against `scrypt$<saltHex>$<derivedHex>` hashes.
 */
export async function verifyPassword(plain: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const salt = parts[1];
  const expectedHex = parts[2];
  if (!salt || !expectedHex || !/^[0-9a-f]+$/i.test(expectedHex)) {
    return false;
  }
  const expected = Buffer.from(expectedHex, 'hex');
  if (expected.length !== KEY_LENGTH) {
    return false;
  }
  const derived = await scryptAsync(plain, salt, expected.length);
  return crypto.timingSafeEqual(derived, expected);
}

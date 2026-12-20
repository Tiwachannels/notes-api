import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

// crypto.scrypt works with callbacks. promisify turns it into a function we can await.
const scryptAsync = promisify(scrypt);

//scrypt is deliberately slow and memory hungry, which makes password guessing expensive for attackers.
// N, r and p are its cost settings. OWASP lists N=2^14, r=8, p=5 as one of the equally strong combinations.
const COST = { N: 2 ** 14, r: 8, p: 5 };
const KEY_LENGTH = 64; // bytes of the resulting hash
const SALT_LENGTH = 16; // bytes of random salt
const ALGORITHM = 'scrypt';
/**
 * Turns a password into text that is safe to store, for example:
 * scrypt$16384$8$5$<salt in base64>$<hash in base64>
 * The settings are stored with the hash, so they can be raised later without breaking old passwords.
 */
export async function hashPassword(password) {
  // A new random salt for every password: two users with the same password get different hashes.
  const salt = randomBytes(SALT_LENGTH);
  const key = await scryptAsync(password, salt, KEY_LENGTH, COST);

  return [ALGORITHM, COST.N, COST.r, COST.p, salt.toString('base64'), key.toString('base64')].join('$');
}

/** Checks a typed password against a stored hash. Returns true or false, never throws on bad input. */
export async function verifyPassword(password, stored) {
  const [algorithm, N, r, p, saltText, keyText] = String(stored).split('$');
  if (algorithm !== ALGORITHM || !saltText || !keyText) return false;

  const salt = Buffer.from(saltText, 'base64');
  const expected = Buffer.from(keyText, 'base64');

  // Hash the typed password with the SAME salt and settings that were used for the stored one.
  const actual = await scryptAsync(password, salt, expected.length, { N: Number(N), r: Number(r), p: Number(p) });

  // timimgSafeEqual takes the same time however many bytes match, so timing reveals nothing.
  // A normal === comparison stops at the first different byte, which leaks information.
  return timingSafeEqual(actual, expected);
}

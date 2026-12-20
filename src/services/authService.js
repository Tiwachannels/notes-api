import { env } from '../config/env.js';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { isLocked, lockUntil, minutesLeft, shouldLock } from '../utils/lockout.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signAuthToken } from './tokenService.js';

// Compared against when the email is unknown, so a missing account takes as long to reject
// as a wrong password. This stops attackers from discovering which email exists.
//'await at the top of a file is allowed in ES module. The hash is made once, when the app starts.
const DUMMY_HASH = await hashPassword('not-a-real-password');

export async function register({ name, email, password }) {
  const passwordHash = await hashPassword(password);

  try {
    return await User.create({ name, email, password: passwordHash });
  } catch (error) {
    // The unique index on email is what really prevents duplicates, even when two requests arrive together.
    if (error.code === 11000) throw new AppError('An account with this email already exists', 409);
    throw error;
  }
}

/** Counts a wrong password. When the limit is reached, locks the account for a while. */
async function recordFailedLogin(userId) {
  // $inc adds 1 inside the database in ONE step. Reading the number, adding 1 in Javascript and saving it.
  // would lose counts when several wrong guesses arrive at the same moment.
  const user = await User.findOneAndUpdate({ id: userId }, { $inc: { failedLoginAttempts: 1 } }, { new: true });

  if (user && shouldLock(user.failedLoginAttempts, env.login.maxFailedAttempts)) {
    await User.updateOne({ id: userId }, { failedLoginAttempts: 0, lockedUntil: lockUntil(env.login.lockMinutes) });
  }
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+password');

  // Locked accounts are refused BEFORE the password is checked. Otherwise an attacker could keep
  // Guessing during the lock and learn the right password from the response
  // Trade-off: this message reveals that the account exists. Many sites accept that; some show the
  // same generic 401 instead. Research "account lockout user enumeration".
  if (user && isLocked(user.lockedUntil)) {
    throw new AppError(`Too many failed attempts. Try again in ${minutesLeft(user.lockedUntil)} minute(s).`, 429);
  }

  // If there is no such user we still do the slow hash work, against the dummy hash.

  const passwordMatches = await verifyPassword(password, user ? user.password : DUMMY_HASH);

  if (!user || !passwordMatches) {
    if (user) await recordFailedLogin(user._id);
    throw new AppError('Invalid email or password', 401);
  }
  if (!user.isActive) {
    throw new AppError('This account has been deactivated', 403);
  }

  // A good login wipes the failure count and any old lock
  await User.updateOne({ id: user.id }, { lastLoginAt: new Date(), failedLoginAttempts: 0, lockedUntil: null });
  return { user, token: signAuthToken(user) };
}

export async function getProfile(userId) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);
  return user;
}

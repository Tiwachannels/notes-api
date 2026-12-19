import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { signAuthToken } from './tokenService.js';

// Compared against when the email is unknown, so a missing account takes as long to reject
// as a wrong password. This stops attackers from discovering which email exists.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', env.bcryptRounds);

export async function register({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

  try {
    return await User.create({ name, email, password: passwordHash });
  } catch (error) {
    // The unique index on email is what really prevents duplicates, even when two requests arrive together.
    if (error.code === 11000) throw new AppError('An account with this email already exists', 409);
    throw error;
  }
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  const passwordMatches = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
  if (!user || !passwordMatches) {
    throw new AppError('Invalid email or password', 401);
  }
  if (!user.isActive) {
    throw new AppError('This account has been deactivated', 403);
  }
  await User.updateOne({ id: user.id }, { lastLoginAt: new Date() });
  return { user, token: signAuthToken(user) };
}

export async function getProfile(userId) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);
  return user;
}

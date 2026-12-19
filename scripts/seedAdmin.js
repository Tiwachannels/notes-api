import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import User from '../src/models/User.js';
import { ROLES } from '../src/utils/constants.js';
import { logger } from '../src/utils/logger.js';

// node scripts/seedAdmin.js
// Creates the admin account from ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in .env
// It is safe to run again: an existing account is left as it is.

try {
  await connectDatabase();
  const existing = await User.findOne({ email: env.seed.adminEmail });
  if (existing) {
    logger.info(`Admin already exists: ${existing.email}`);
  } else {
    const password = await bcrypt.hash(env.seed.adminPassword, env.bcryptRounds);
    const admin = await User.create({
      name: env.seed.adminName,
      email: env.seed.adminEmail,
      password,
      role: ROLES.ADMIN,
    });
    logger.info(`Admin created: ${admin.email}`);
  }
} catch (error) {
  logger.error('Seeding failed', { error: error.stack });
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}

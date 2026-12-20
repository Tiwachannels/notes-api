import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import User from '../src/models/User.js';
import { ROLES } from '../src/utils/constants.js';
import { logger } from '../src/utils/logger.js';
import { hashPassword } from '../src/utils/password.js';

// npm run seed (which runs: node --env-file=.env scripts/seedAdmin.js)
// creates the adminaccount from ADMIN_NAME, ADMIN_PASSWORD in .env.
// It is safe to run again: an existing account is left as it is.

try {
  await connectDatabase();
  const existing = await User.findOne({ email: env.seed.adminEmail });
  if (existing) {
    logger.info(`Admin already exists: ${existing.email}`);
  } else {
    const admin = await User.create({
      name: env.seed.adminName,
      email: env.seed.adminEmail,
      password: await hashPassword(env.seed.adminPassword),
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

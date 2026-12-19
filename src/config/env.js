import Joi from 'joi';

// Every setting the app reads is described here once: its type, its limits and its default.
// Node itself loads the .env file (see the --env-file flag in package.jsom), so no dotenv package is needed.
const schema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().port().default(3000),
  BASE_URL: Joi.string().url().allow(''),
  CORS_ORIGINS: Joi.string().allow('').default(''),
  TRUST_PROXY: Joi.number().integer().min(0).default(0),

  MONGO_URI: Joi.string()
    .pattern(/^mongodb(\+srv)?:\/\//, 'MongoDB connection string')
    .required(),

  JWT_SECRET: Joi.string().min(32).required(),
  JWT_EXPIRES_IN_DAYS: Joi.number().integer().min(1).max(365).default(7),
  COOKIE_NAME: Joi.string().default('token'),
  COOKIE_SAMESITE: Joi.string().valid('lax', 'strict', 'none').default('lax'),
  COOKIE_SECURE: Joi.boolean(), // no default here: it depends on NODE_ENV, decided below

  LOGIN_MAX_FAILED_ATTEMPTS: Joi.number().integer().min(1).default(5),
  LOGIN_LOCK_MINUTES: Joi.number().integer().min(1).default(15),

  RATE_LIMIT_ENABLED: Joi.boolean().default(true),
  RATE_LIMIT_WINDOW_MINUTES: Joi.number().integer().min(1).default(15),
  RATE_LIMIT_MAX: Joi.number().integer().min(1).default(300),
  RATE_LIMIT_AUTH_MAX: Joi.number().integer().min(1).default(20),

  LOG_LEVEL: Joi.string().valid('error', 'warn', 'info', 'http', 'debug'),

  ADMIN_NAME: Joi.string().default('Admin'),
  ADMIN_EMAIL: Joi.string().email().default('admin@example.com'),
  ADMIN_PASSWORD: Joi.string().default('ChangeMe123'),
}).unknown(true); // the computer has many other variables {PATH, HOME...}. Ignore them.

// abortEarly: false collects EVERY problem, so you fixthem all at once instead of one per restart.
const { value: raw, error } = schema.validate(process.env, { abortEarly: false });

if (error) {
  const problems = error.details.map((detail) => `  - ${detail.message}`).join('\n');
  throw new Error(`Invalid environment settings:\n${problems}\nCopy .env.example to .env and fix the values above.`);
}

const isProduction = raw.NODE_ENV === 'production';

// Rules that involve morethan one setting cannot live in the schema above.
if (isProduction && raw.JWT_SECRET.startsWith('replace-this')) {
  throw new Error('JWT_SECRET is still the example value. Generate a real one before running in production. ');
}

const cookieSecure = raw.COOKIE_SECURE ?? isProduction;
// Browsers reject a SameSite=None cokie that is not Secure, so catch the mistake at start-up.
if (raw.COOKIE_SAMESITE === 'none' && !cookieSecure) {
  throw new Error('COOKIE_SAMESITE=none needs COOKIE_SECURE=true (and HTTPS).');
}

export const env = Object.freeze({
  nodeEnv: raw.NODE_ENV,
  isProduction,
  port: raw.PORT,
  // Public address of this API, without a trailing slash.
  baseUrl: (raw.BASE_URL || `http://localhost:${raw.PORT}`).replace(/\/+$/, ''),
  trustProxy: raw.TRUST_PROXY,
  corsOrigins: raw.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  mongoUri: raw.MONGO_URI,
  jwt: {
    secret: raw.JWT_SECRET,
    expiresInDays: raw.JWT_EXPIRES_IN_DAYS,
  },

  cookie: {
    name: raw.COOKIE_NAME,
    sameSite: raw.COOKIE_SAMESITE,
    secure: cookieSecure,
    maxAgeMs: raw.JWT_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000,
  },

  login: {
    maxFailedAttempts: raw.LOGIN_MAX_FAILED_ATTEMPTS,
    lockMinutes: raw.LOGIN_LOCK_MINUTES,
  },

  rateLimit: {
    enabled: raw.RATE_LIMIT_ENABLED,
    windowMs: raw.RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
    max: raw.RATE_LIMIT_MAX,
    authMax: raw.RATE_LIMIT_AUTH_MAX,
  },

  logLevel: raw.LOG_LEVEL ?? (isProduction ? 'http' : 'debug'),

  seed: {
    adminName: raw.ADMIN_NAME,
    adminEmail: raw.ADMIN_EMAIL.toLowerCase(),
    adminPassword: raw.ADMIN_PASSWORD,
  },
});

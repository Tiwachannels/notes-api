// Pure helpers for account lockout. They take values in and return values out, so they are easy to test.
/**Is the account locked at this moment? lockedUntil is a Date, or null when never locked. */
export const isLocked = (lockedUntil, now = new Date()) => Boolean(lockedUntil) && lockedUntil > now;
/** How many minutes remain, rounded Up so the message never says "0 minutes" while still locked */
export const minutesLeft = (lockedUntil, now = new Date()) => Math.max(1, Math.ceil((lockedUntil - now) / 60_000));
/** After a failed login, has the account reached the limit? */
export const shouldLock = (failedAttempts, maxAttempts) => failedAttempts >= maxAttempts;

/** The moment a new lock ends. */
export const lockUntil = (lockMinutes, now = new Date()) => new Date(now.getTime() + lockMinutes * 60_000);

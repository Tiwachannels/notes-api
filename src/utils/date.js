const MS_PER_DAY = 24 * 60 * 60 * 1000;
/**
 * A new Date that is `days` after the given one. Does not change the
 * original.
 */
export const addDays = (date, days) => new Date(date.getTime() + days * MS_PER_DAY);

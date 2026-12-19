export const ROLES = Object.freeze({
  USER: 'user',
  ADMIN: 'admin',
});

export const ROLE_VALUES = Object.values(ROLES);

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 50;

export const PASSWORD_MIN_LENGTH = 8;
// Unlike bcrypt (which only reads 72 bytes), scrypt reads the whole password.
// We still cap it, so nobody can make the server hash a gigantic string.
export const PASSWORD_MAX_LENGTH = 128;

// ------------- Notes ------------------
export const NOTE_TITLE_MAX = 150;
// The Json body limit is 10kb, so a note's text must stay below it.
export const NOTE_CONTENT_MAX = 8000;
export const NOTE_TAGS_MAX = 10;
export const NOTE_TAG_MAX = 30;
// A deleted note waits in the trash this many days, then the database removes it by itself.
export const NOTE_TRASH_DAYS = 30;

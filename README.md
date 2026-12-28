# Notes API

A private notes API. Every note belongs to one user, can have tags, can be pinned, and goes to a trash for 30 days when deleted. Built on the API Starter template: Express 5, MongoDB (Mongoose), Joi validation, cookie-based JWT authentication, scrypt password hashing and tests.

**Stack:** Node.js 22 (ES modules), Express 5, MongoDB with Mongoose, Joi, JWT in an httpOnly cookie, scrypt (built into Node), Winston, Helmet, express-rate-limit, Swagger UI.

## Quick start

You need Node.js 22 or newer and a MongoDB database (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster is the easiest).

```bash
npm install
cp .env.example .env     # Windows: copy .env.example .env. Then set MONGO_URI and JWT_SECRET
npm run seed             # creates the admin account from ADMIN_EMAIL and ADMIN_PASSWORD
npm run dev              # starts the API with auto restart on http://localhost:3000
```

Interactive documentation is at `http://localhost:3000/docs`.

## Scripts

| Script            | What it does                                                                |
| ----------------- | --------------------------------------------------------------------------- |
| `npm run dev`     | Starts the server, loads `.env`, restarts when a file changes               |
| `npm start`       | Starts the server (production: the host provides the environment variables) |
| `npm run seed`    | Creates the admin account. Safe to run again                                |
| `npm test`        | Runs the unit tests and the offline integration tests                       |
| `npm run test:db` | Runs the end-to-end tests against a temporary in-memory MongoDB             |
| `npm run lint`    | Checks the code with ESLint                                                 |
| `npm run format`  | Formats the code with Prettier                                              |

## Endpoints

| Method | Path                        | Access    | Purpose                                                 |
| ------ | --------------------------- | --------- | ------------------------------------------------------- |
| GET    | `/health`                   | public    | Is the process alive?                                   |
| GET    | `/ready`                    | public    | Is the database connected?                              |
| GET    | `/docs`                     | public    | Interactive API documentation                           |
| POST   | `/api/v1/auth/register`     | public    | Create an account (always role `user`)                  |
| POST   | `/api/v1/auth/login`        | public    | Log in and set the auth cookie                          |
| POST   | `/api/v1/auth/logout`       | public    | Clear the auth cookie                                   |
| GET    | `/api/v1/auth/me`           | logged in | The current user                                        |
| POST   | `/api/v1/notes`             | logged in | Create a note                                           |
| GET    | `/api/v1/notes`             | logged in | List your notes (`q`, `tag`, `pinned`, `page`, `limit`) |
| GET    | `/api/v1/notes/trash`       | logged in | List your trash                                         |
| GET    | `/api/v1/notes/:id`         | logged in | Get one note                                            |
| PATCH  | `/api/v1/notes/:id`         | logged in | Change title, content or tags                           |
| PATCH  | `/api/v1/notes/:id/pin`     | logged in | Pin or unpin (`{ "isPinned": true }`)                   |
| DELETE | `/api/v1/notes/:id`         | logged in | Move a note to the trash                                |
| POST   | `/api/v1/notes/:id/restore` | logged in | Take a note out of the trash                            |

Responses look like `{ "success": true, "message": "...", "data": { }, "meta": { } }`. Errors look like `{ "success": false, "message": "...", "errors": [{ "field": "title", "message": "..." }] }`.

## Rules

- A note belongs to one user. Accessing someone else's note, and a note that does not exist, both answer `404`.
- Pinned notes come first, then the most recently changed.
- Tags are cleaned automatically: lower case, trimmed, no duplicates, at most 10.
- A trashed note is removed by MongoDB itself 30 days later (a TTL index), so no cleanup job is needed.
- After 5 wrong passwords in a row an account is locked for 15 minutes.

## Design decisions

- **Ownership is part of the query.** Every service query includes the user id, so another person's data cannot even be found.
- **Soft delete with a database timer.** Deleting sets `deletedAt` and `purgeAt`; a TTL index erases the note at `purgeAt`. Restoring removes `purgeAt`.
- **Explicit pin state, not a toggle.** `{ "isPinned": true }` can be repeated safely.
- **Indexes match the queries.** A compound index for the main list, one for tags, one full-text index with weights, and the TTL index.
- **scrypt for passwords.** It is built into Node, so there is nothing to install. Argon2id is the other recommended choice.
- **Layers of protection:** Joi rejects unknown fields and wrong types (which also blocks NoSQL injection), account lockout slows guessing, rate limits slow bots, and an Origin check blocks cross-site requests.
- **Settings are validated at start-up** with a Joi schema, and all problems are reported together.
- **Logs go to the console only.** The platform collects them.

## Deploying

Set `NODE_ENV=production`, `MONGO_URI`, a long random `JWT_SECRET`, `TRUST_PROXY=1`, `CORS_ORIGINS` and **`BASE_URL` (your real public address)** on the host. Build command `npm install`, start command `npm start`, health check path `/health`. A `Dockerfile` is included for container hosts.

import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/** The session token that is stored in the login cookie. */
export const signAuthToken = (user) =>
  jwt.sign({ sub: String(user._id), role: user.role }, env.jwt.secret, {
    algorithm: 'HS256',
    expiresIn: `${env.jwt.expiresInDays}d`,
  });

export const verifyAuthToken = (token) => jwt.verify(token, env.jwt.secret, { algorithms: ['HS256'] });

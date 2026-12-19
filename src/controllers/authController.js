import { env } from '../config/env.js';
import { authCookieOptions } from '../config/middleware.js';
import * as authService from '../services/authService.js';
import { sendSuccess } from '../utils/response.js';

const setAuthCookie = (res, token) =>
  res.cookie(env.cookie.name, token, { ...authCookieOptions, maxAge: env.cookie.maxAgeMs });

export const register = async (req, res) => {
  const { name, email, password } = req.body;
  const user = await authService.register({ name, email, password });
  return sendSuccess(res, { statusCode: 201, message: 'Account created', data: { user } });
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  const { user, token } = await authService.login({ email, password });

  setAuthCookie(res, token);
  return sendSuccess(res, { message: 'Logged in successfully', data: { user } });
};

export const logout = (req, res) => {
  res.clearCookie(env.cookie.name, authCookieOptions);
  return sendSuccess(res, { message: 'Logged out successfully' });
};

export const me = async (req, res) => {
  const user = await authService.getProfile(req.user.id);
  return sendSuccess(res, { message: 'Current user', data: { user } });
};

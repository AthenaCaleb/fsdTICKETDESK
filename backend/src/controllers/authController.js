import asyncHandler from '../middlewares/asyncHandler.js';
import * as authService from '../services/authService.js';
import ApiError from '../utils/ApiError.js';
import { success } from '../utils/response.js';

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { accessToken, refreshToken, user } = await authService.login(email, password);
  return success(res, { accessToken, refreshToken, user }, 'Login successful');
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    throw ApiError.badRequest('refreshToken is required');
  }
  const tokens = await authService.refresh(refreshToken);
  return success(res, tokens, 'Token refreshed');
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.user.id);
  return success(res, null, 'Logged out');
});

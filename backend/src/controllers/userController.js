import asyncHandler from '../middlewares/asyncHandler.js';
import * as userService from '../services/userService.js';
import { success } from '../utils/response.js';

export const listUsers = asyncHandler(async (req, res) => {
  const users = await userService.listUsers({ role: req.query.role });
  return success(res, users, 'Users fetched');
});

import asyncHandler from '../middlewares/asyncHandler.js';
import * as dashboardService from '../services/dashboardService.js';
import { success } from '../utils/response.js';

export const getSummary = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getSummary(req.user);
  return success(res, summary, 'Dashboard summary fetched');
});

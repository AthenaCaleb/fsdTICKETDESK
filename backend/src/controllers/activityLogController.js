import asyncHandler from '../middlewares/asyncHandler.js';
import * as activityLogService from '../services/activityLogService.js';
import { success } from '../utils/response.js';

export const listActivity = asyncHandler(async (req, res) => {
  const activity = await activityLogService.listForTicket(req.params.id);
  return success(res, activity, 'Activity log fetched');
});

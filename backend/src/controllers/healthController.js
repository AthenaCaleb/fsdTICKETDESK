import mongoose from 'mongoose';
import asyncHandler from '../middlewares/asyncHandler.js';
import { success } from '../utils/response.js';

export const getHealth = asyncHandler(async (req, res) => {
  const dbState = mongoose.connection.readyState; // 1 = connected
  return success(res, {
    status: 'ok',
    uptimeSeconds: Math.round(process.uptime()),
    database: dbState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

import mongoose from 'mongoose';
import asyncHandler from '../middlewares/asyncHandler.js';
import { success } from '../utils/response.js';

// TODO(STUDENT): Implement a real health check.
// It should report:
//   - status: 'ok'
//   - uptimeSeconds: how long the process has been running
//   - database: 'connected' or 'disconnected'
//   - timestamp: current time, ISO format
// Pattern to follow: `process.uptime()` gives you the process uptime in
// seconds directly. For the database state, import mongoose
// (`import mongoose from 'mongoose'`) and check
// `mongoose.connection.readyState` - `1` means connected, anything else
// means it isn't. Every other controller in this app builds a plain
// object and passes it to success(res, data, message) exactly like the
// placeholder below does - follow that same shape.
// Test it: GET /api/health (no auth header needed) should return
// { status: 'ok', uptimeSeconds: <a real number>, database: 'connected',
// timestamp: <a real ISO date> } once implemented, instead of the
// hardcoded placeholder below.
export const getHealth = asyncHandler(async (req, res) => {
  const uptimeSeconds = process.uptime();
  const database = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  const timestamp = new Date().toISOString();

  return success(res, {
    status: 'ok',
    uptimeSeconds,
    database,
    timestamp,
  }, 'Health status retrieved');
});

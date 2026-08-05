import express from 'express';
import * as dashboardController from '../controllers/dashboardController.js';
import authenticate from '../middlewares/auth.js';

const router = express.Router();

/**
 * @openapi
 * /dashboard/summary:
 *   get:
 *     summary: Aggregated ticket counts by status/priority, role-scoped
 *     tags: [Dashboard]
 *     responses:
 *       200: { description: Dashboard summary }
 */
router.get('/summary', authenticate, dashboardController.getSummary);

export default router;

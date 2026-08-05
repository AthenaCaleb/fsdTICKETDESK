import express from 'express';
import * as healthController from '../controllers/healthController.js';

const router = express.Router();

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Basic health check (no auth required)
 *     tags: [Health]
 *     security: []
 *     responses:
 *       200: { description: Service is healthy }
 */
router.get('/', healthController.getHealth);

export default router;

import express from 'express';
import * as userController from '../controllers/userController.js';
import authenticate from '../middlewares/auth.js';
import requireRole from '../middlewares/requireRole.js';
import validate from '../middlewares/validate.js';
import { listUsersValidator } from '../validators/userValidators.js';

const router = express.Router();

/**
 * @openapi
 * /users:
 *   get:
 *     summary: List users, optionally filtered by role (Admin only)
 *     description: >
 *       Exists primarily so an Admin can pick which Agent to assign a
 *       ticket to (?role=Agent) - Agents self-assign and never need this.
 *     tags: [Users]
 *     parameters:
 *       - in: query
 *         name: role
 *         schema: { type: string, enum: [Admin, Agent, Requester] }
 *     responses:
 *       200: { description: User list }
 *       403: { description: Admins only }
 */
router.get('/', authenticate, requireRole('Admin'), listUsersValidator, validate, userController.listUsers);

export default router;

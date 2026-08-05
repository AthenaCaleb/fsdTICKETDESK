import express from 'express';
import * as notificationController from '../controllers/notificationController.js';
import authenticate from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import {
  listNotificationsValidator,
  notificationIdParamValidator,
} from '../validators/notificationValidators.js';

const router = express.Router();

router.use(authenticate);

/**
 * @openapi
 * /notifications:
 *   get:
 *     summary: List the current user's notifications (paginated, unread-first)
 *     tags: [Notifications]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200: { description: Notification list }
 */
router.get('/', listNotificationsValidator, validate, notificationController.listNotifications);

/**
 * @openapi
 * /notifications/{id}/read:
 *   patch:
 *     summary: Mark a notification as read
 *     tags: [Notifications]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Notification marked as read }
 *       404: { description: Notification not found }
 */
router.patch('/:id/read', notificationIdParamValidator, validate, notificationController.markRead);

export default router;

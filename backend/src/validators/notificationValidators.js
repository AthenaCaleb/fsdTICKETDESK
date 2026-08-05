import { param, query } from 'express-validator';

export const listNotificationsValidator = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

export const notificationIdParamValidator = [param('id').isMongoId().withMessage('Invalid notification id')];

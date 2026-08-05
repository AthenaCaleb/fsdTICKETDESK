import { body, param } from 'express-validator';

export const sendChatMessageValidator = [
  param('id').isMongoId().withMessage('Invalid ticket id'),
  body('message').isString().trim().isLength({ min: 1, max: 2000 }).withMessage('Message must be 1-2000 characters'),
];

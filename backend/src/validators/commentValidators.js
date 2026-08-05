import { body, param } from 'express-validator';

export const addCommentValidator = [
  param('id').isMongoId().withMessage('Invalid ticket id'),
  body('message').isString().trim().isLength({ min: 1, max: 5000 }).withMessage('Message must be 1-5000 characters'),
];

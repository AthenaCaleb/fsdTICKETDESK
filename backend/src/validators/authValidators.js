import { body } from 'express-validator';

export const loginValidator = [
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

export const refreshTokenValidator = [
  body('refreshToken').isString().notEmpty().withMessage('refreshToken is required'),
];

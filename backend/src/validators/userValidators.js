import { query } from 'express-validator';

export const listUsersValidator = [
  query('role').optional().isIn(['Admin', 'Agent', 'Requester']).withMessage('Invalid role filter'),
];

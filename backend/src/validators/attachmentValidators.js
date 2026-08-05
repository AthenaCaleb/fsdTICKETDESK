import { param } from 'express-validator';

export const attachmentIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid ticket id'),
  param('fileId').isMongoId().withMessage('Invalid attachment id'),
];

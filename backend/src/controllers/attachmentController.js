import asyncHandler from '../middlewares/asyncHandler.js';
import * as attachmentService from '../services/attachmentService.js';
import ApiError from '../utils/ApiError.js';
import { success } from '../utils/response.js';

export const uploadAttachment = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('No file uploaded');
  }
  const attachment = await attachmentService.addAttachment(req.user, req.ticket, req.file);
  return success(res, attachment, 'Attachment uploaded', 201);
});

export const downloadAttachment = asyncHandler(async (req, res) => {
  const { stream, mimeType, originalFilename } = attachmentService.getAttachmentStream(
    req.ticket,
    req.params.fileId
  );
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Disposition', `inline; filename="${originalFilename}"`);
  stream.pipe(res);
});

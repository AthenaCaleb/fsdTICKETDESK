import fs from 'fs';
import * as storage from './storage/index.js';
import ApiError from '../utils/ApiError.js';
import * as activityLogService from './activityLogService.js';

export async function addAttachment(user, ticket, file) {
  const { filename } = await storage.upload(file);

  ticket.attachments.push({
    filename,
    // Placeholder until the subdocument has an _id assigned below - never
    // exposes the raw filesystem path, only the controller-served route.
    url: '',
    mimeType: file.mimetype,
    size: file.size,
    uploadedBy: user.id,
    uploadedAt: new Date(),
  });

  const saved = ticket.attachments[ticket.attachments.length - 1];
  saved.url = `/api/tickets/${ticket._id}/attachments/${saved._id}`;

  await ticket.save();

  await activityLogService.record(ticket._id, 'attachment_added', user.id, {
    filename,
    mimeType: file.mimetype,
  });

  return saved;
}

/**
 * Resolves an attachment's metadata + a readable file stream for the
 * download controller. The raw filesystem path never reaches the client -
 * the controller streams bytes through this function's return value.
 */
export function getAttachmentStream(ticket, fileId) {
  const attachment = ticket.attachments.id(fileId);
  if (!attachment) {
    throw ApiError.notFound('Attachment not found');
  }

  const absolutePath = storage.absolutePath(attachment.filename);
  if (!fs.existsSync(absolutePath)) {
    throw ApiError.notFound('Attachment file is missing from storage');
  }

  return {
    stream: fs.createReadStream(absolutePath),
    mimeType: attachment.mimeType,
    originalFilename: attachment.filename,
  };
}

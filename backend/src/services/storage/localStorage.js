import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import crypto from 'crypto';
import config from '../../config/index.js';

const uploadRoot = path.resolve(process.cwd(), config.uploadDir);

if (!fsSync.existsSync(uploadRoot)) {
  fsSync.mkdirSync(uploadRoot, { recursive: true });
}

function safeExtension(originalname) {
  const ext = path.extname(originalname);
  // Whitelist-style sanitization: only keep a short alnum extension, drop
  // anything else (guards against path traversal via a crafted filename).
  return /^\.[a-zA-Z0-9]{1,10}$/.test(ext) ? ext : '';
}

/**
 * Local-disk implementation of the storage adapter interface (see
 * storageInterface.js). Used by default in dev/CI; a cloudStorage.js
 * adapter (Cloudinary/S3) can implement the same three methods and be
 * swapped in via storage/index.js with zero changes to attachmentService.
 */
export async function upload(file) {
  const uniqueName = `${crypto.randomUUID()}${safeExtension(file.originalname)}`;
  const destination = path.join(uploadRoot, uniqueName);

  await fs.writeFile(destination, file.buffer);

  return {
    filename: uniqueName,
    url: getUrl(uniqueName),
  };
}

export function getUrl(filename) {
  // Never expose the raw filesystem path - always route through the
  // controller-served download endpoint.
  return `/api/tickets/attachments/file/${filename}`;
}

export async function del(filename) {
  const target = path.join(uploadRoot, filename);
  await fs.rm(target, { force: true });
}

export function absolutePath(filename) {
  return path.join(uploadRoot, filename);
}

export { uploadRoot };
export { del as delete };

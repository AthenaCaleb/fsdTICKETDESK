import multer from 'multer';
import config from '../config/index.js';
import ApiError from '../utils/ApiError.js';

// Accept only images and PDFs, matching CLAUDE.md section 7. Multer buffers
// to memory here; services/storage/localStorage.js is responsible for
// persisting the buffer to disk (or, later, a cloud bucket) so this
// middleware stays storage-agnostic.
export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];

const storage = multer.memoryStorage();

function fileFilter(req, file, cb) {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return cb(ApiError.badRequest(`Unsupported file type: ${file.mimetype}`));
  }
  cb(null, true);
}

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.maxUploadSizeMb * 1024 * 1024,
  },
});

// Translates Multer's own errors (e.g. LIMIT_FILE_SIZE) into the shared
// error format instead of letting them fall through as raw 500s.
export function handleUploadErrors(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(ApiError.badRequest(`File exceeds the ${config.maxUploadSizeMb}MB limit`));
    }
    return next(ApiError.badRequest(err.message));
  }
  next(err);
}

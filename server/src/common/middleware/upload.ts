import multer from 'multer';
import { env } from '../../config/env';
import { AppError } from '../errors/AppError';

const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

/**
 * Files are held in memory only: they are validated, then handed to the storage
 * provider. Nothing is written to disk by the API itself, and SVG is refused
 * because it can carry script.
 */
export const singleImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(
        new AppError('UNSUPPORTED_MEDIA_TYPE', 'Only JPEG, PNG, WebP and AVIF images are accepted'),
      );
      return;
    }
    callback(null, true);
  },
}).single('file');

export const multipleImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 10 },
  fileFilter: (_request, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(
        new AppError('UNSUPPORTED_MEDIA_TYPE', 'Only JPEG, PNG, WebP and AVIF images are accepted'),
      );
      return;
    }
    callback(null, true);
  },
}).array('files', 10);

/**
 * Confirms the bytes really are one of the accepted image types, so a renamed
 * executable cannot pass the MIME check.
 */
export async function assertRealImage(buffer: Buffer): Promise<void> {
  const { fileTypeFromBuffer } = await import('file-type');
  const detected = await fileTypeFromBuffer(buffer);

  if (!detected || !allowedMimeTypes.has(detected.mime)) {
    throw new AppError(
      'UNSUPPORTED_MEDIA_TYPE',
      'The file content is not a JPEG, PNG, WebP or AVIF image',
    );
  }
}

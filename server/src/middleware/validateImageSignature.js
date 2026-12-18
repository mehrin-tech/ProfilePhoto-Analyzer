import path from 'node:path';
import { fileTypeFromBuffer } from 'file-type';
import { AppError } from '../utils/AppError.js';

const ALLOWED_IMAGE_TYPES = new Map([
  ['image/jpeg', ['.jpg', '.jpeg']],
  ['image/png', ['.png']],
  ['image/webp', ['.webp']],
]);

export async function validateImageSignature(req, res, next) {
  req.analysisStage = 'signature_validation';
  if (!req.file) {
    return next(new AppError('Upload one image in the "image" field.', 400, 'IMAGE_REQUIRED'));
  }

  try {
    const detectedType = await fileTypeFromBuffer(req.file.buffer);

    if (!detectedType) {
      return next(
        new AppError('The uploaded file is not a valid supported image.', 400, 'INVALID_IMAGE')
      );
    }

    const allowedExtensions = ALLOWED_IMAGE_TYPES.get(detectedType.mime);
    if (!allowedExtensions) {
      return next(
        new AppError('Only JPEG, PNG, and WebP images are supported.', 415, 'UNSUPPORTED_IMAGE_TYPE')
      );
    }

    const extension = path.extname(req.file.originalname).toLowerCase();
    if (req.file.mimetype !== detectedType.mime || !allowedExtensions.includes(extension)) {
      return next(
        new AppError(
          'The image contents do not match its filename or MIME type.',
          400,
          'IMAGE_METADATA_MISMATCH'
        )
      );
    }

    req.file.detectedMimeType = detectedType.mime;
    req.analysisStage = 'signature_validated';
    return next();
  } catch (err) {
    return next(err);
  }
}

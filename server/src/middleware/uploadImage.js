import multer from 'multer';
import { AppError } from '../utils/AppError.js';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

const parseImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
    fields: 0,
    parts: 1,
  },
}).single('image');

export function uploadImage(req, res, next) {
  req.analysisStage = 'upload_parsing';
  parseImageUpload(req, res, (err) => {
    if (!err) {
      req.analysisStage = 'upload_received';
      return next();
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError('Image must be 5 MB or smaller.', 413, 'PAYLOAD_TOO_LARGE'));
      }

      if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
        return next(
          new AppError('Upload exactly one image using the "image" field.', 400, 'INVALID_UPLOAD')
        );
      }

      return next(new AppError('The image upload could not be processed.', 400, 'INVALID_UPLOAD'));
    }

    return next(err);
  });
}

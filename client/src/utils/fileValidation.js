export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const IMAGE_ACCEPT_ATTRIBUTE = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp';

const EXTENSION_MIME_TYPES = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

function failure(error) {
  return { valid: false, error };
}

export function validateImageFiles(files) {
  const selectedFiles = Array.from(files ?? []);

  if (selectedFiles.length === 0) {
    return failure('Choose a photo to continue.');
  }

  if (selectedFiles.length !== 1) {
    return failure('Please select one photo at a time.');
  }

  const [file] = selectedFiles;
  const extension = file.name.match(/\.([^.]+)$/)?.[1]?.toLowerCase();
  const expectedMimeType = EXTENSION_MIME_TYPES[extension];
  const mimeType = file.type.toLowerCase();

  if (!expectedMimeType || !['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
    return failure('Choose a JPG, JPEG, PNG, or WebP photo.');
  }

  if (mimeType !== expectedMimeType) {
    return failure('The file extension and image type do not match. Choose a valid photo file.');
  }

  if (file.size === 0) {
    return failure('This file is empty. Please choose another photo.');
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return failure('Your photo must be 5 MB or smaller.');
  }

  return { valid: true, file };
}

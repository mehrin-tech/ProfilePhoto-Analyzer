import assert from 'node:assert/strict';
import test from 'node:test';
import { MAX_IMAGE_SIZE_BYTES, validateImageFiles } from '../src/utils/fileValidation.js';

function createFile(name, type, size = 1024) {
  return { name, type, size };
}

test('accepts JPG, JPEG, PNG, and WebP when extension and MIME type match', () => {
  const cases = [
    createFile('profile.jpg', 'image/jpeg'),
    createFile('profile.JPEG', 'image/jpeg'),
    createFile('profile.png', 'image/png'),
    createFile('profile.webp', 'image/webp'),
  ];

  for (const file of cases) {
    assert.deepEqual(validateImageFiles([file]), { valid: true, file });
  }
});

test('rejects unsupported formats and extension/MIME mismatches', () => {
  assert.equal(validateImageFiles([createFile('document.pdf', 'application/pdf')]).valid, false);
  assert.equal(validateImageFiles([createFile('photo.jpg', 'image/png')]).valid, false);
  assert.equal(validateImageFiles([createFile('photo.jpg', '')]).valid, false);
  assert.equal(validateImageFiles([createFile('png', 'image/png')]).valid, false);
});

test('rejects selections with no file or more than one file', () => {
  assert.equal(validateImageFiles([]).valid, false);
  assert.equal(validateImageFiles(undefined).valid, false);
  assert.equal(
    validateImageFiles([
      createFile('first.jpg', 'image/jpeg'),
      createFile('second.png', 'image/png'),
    ]).valid,
    false,
  );
});

test('allows files at the 5 MB limit and rejects larger or empty files', () => {
  assert.equal(
    validateImageFiles([createFile('limit.png', 'image/png', MAX_IMAGE_SIZE_BYTES)]).valid,
    true,
  );
  assert.equal(
    validateImageFiles([createFile('large.png', 'image/png', MAX_IMAGE_SIZE_BYTES + 1)]).error,
    'Your photo must be 5 MB or smaller.',
  );
  assert.equal(
    validateImageFiles([createFile('empty.webp', 'image/webp', 0)]).valid,
    false,
  );
});

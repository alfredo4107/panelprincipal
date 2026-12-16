import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeCenterSquareCrop,
  getInitials,
  MAX_PROFILE_PHOTO_BYTES,
  validateProfilePhotoFile,
} from './avatar';

describe('avatar utilities', () => {
  it('computes employee initials cleanly', () => {
    assert.equal(getInitials('Sofía Hernández García'), 'SH');
    assert.equal(getInitials('  carlos   mendoza '), 'CM');
    assert.equal(getInitials('Ana'), 'AN');
    assert.equal(getInitials(''), 'EM');
  });

  it('validates allowed image formats and 5 MB max size', () => {
    assert.equal(
      validateProfilePhotoFile({ name: 'foto.jpg', type: 'image/jpeg', size: 250_000 }),
      null,
    );
    assert.equal(
      validateProfilePhotoFile({ name: 'foto.png', type: 'image/png', size: 1_000_000 }),
      null,
    );
    assert.equal(
      validateProfilePhotoFile({ name: 'foto.webp', type: 'image/webp', size: 1024 }),
      null,
    );
    assert.match(
      validateProfilePhotoFile({ name: 'doc.pdf', type: 'application/pdf', size: 1024 }) || '',
      /Formato no compatible/,
    );
    assert.match(
      validateProfilePhotoFile({ name: 'anim.gif', type: 'image/gif', size: 1024 }) || '',
      /Formato no compatible/,
    );
    assert.match(
      validateProfilePhotoFile({
        name: 'pesada.jpg',
        type: 'image/jpeg',
        size: MAX_PROFILE_PHOTO_BYTES + 1,
      }) || '',
      /5 MB/,
    );
  });

  it('computes centered square crop coordinates', () => {
    assert.deepEqual(computeCenterSquareCrop(1200, 800), {
      sx: 200,
      sy: 0,
      size: 800,
    });
    assert.deepEqual(computeCenterSquareCrop(600, 1000), {
      sx: 0,
      sy: 200,
      size: 600,
    });
  });
});

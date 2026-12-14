import multer from 'multer';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { STORAGE_DIR } from '../db/index.js';
import { HttpError } from './util.js';

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml'];
const DOC_TYPES = [
  ...IMAGE_TYPES,
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/csv',
];

export function uploader({ folder = 'media', kinds = 'doc', maxMb = 10 } = {}) {
  const dir = join(STORAGE_DIR, 'private', folder);
  mkdirSync(dir, { recursive: true });
  const allowed = kinds === 'image' ? IMAGE_TYPES : kinds === 'any' ? [...DOC_TYPES, 'application/zip'] : DOC_TYPES;
  return multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, dir),
      filename: (_req, file, cb) => {
        const ext = (file.originalname.match(/\.[a-z0-9]+$/i)?.[0] || '').toLowerCase().slice(0, 10);
        cb(null, `${Date.now()}-${randomBytes(6).toString('hex')}${ext}`);
      },
    }),
    limits: { fileSize: maxMb * 1024 * 1024, files: 5 },
    fileFilter: (_req, file, cb) => {
      if (!allowed.includes(file.mimetype)) {
        return cb(new HttpError(400, `File type ${file.mimetype} is not allowed.`));
      }
      cb(null, true);
    },
  });
}

export const mediaUpload = uploader({ folder: 'media', kinds: 'image', maxMb: 6 });
export const resourceUpload = uploader({ folder: 'resources', kinds: 'doc', maxMb: 20 });
export const formUpload = uploader({ folder: 'forms', kinds: 'doc', maxMb: 10 });

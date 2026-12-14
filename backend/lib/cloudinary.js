import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

/**
 * Cloudinary image upload.
 *
 * Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.
 * When they are missing the app keeps using local /media files.
 * Uploads use a signed request, so the API secret never reaches the browser.
 */

export function cloudinarySettings() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || '';
  const apiKey = process.env.CLOUDINARY_API_KEY || '';
  const apiSecret = process.env.CLOUDINARY_API_SECRET || '';
  return {
    configured: !!(cloudName && apiKey && apiSecret),
    cloudName,
    apiKey,
    apiSecret,
    folder: process.env.CLOUDINARY_FOLDER || 'risylab',
  };
}

export const cloudinaryConfigured = () => cloudinarySettings().configured;

/**
 * Turn a Cloudinary secure URL into its public_id.
 * https://res.cloudinary.com/<cloud>/image/upload/v123/risylab/abc.png -> risylab/abc
 */
export function cloudinaryPublicId(url) {
  if (!url || typeof url !== 'string' || !url.includes('/upload/')) return null;
  const after = url.split('/upload/')[1] || '';
  const noVersion = after.replace(/^v\d+\//, '');
  return noVersion.replace(/\.[a-z0-9]+$/i, '') || null;
}

export async function destroyFromCloudinary(publicId) {
  const config = cloudinarySettings();
  if (!config.configured || !publicId) return false;

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash('sha1')
    .update(`public_id=${publicId}&timestamp=${timestamp}${config.apiSecret}`)
    .digest('hex');

  const body = new FormData();
  body.append('public_id', publicId);
  body.append('timestamp', String(timestamp));
  body.append('api_key', config.apiKey);
  body.append('signature', signature);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`, {
    method: 'POST',
    body,
  });
  const payload = await response.json().catch(() => null);
  return response.ok && payload?.result === 'ok';
}

export async function uploadToCloudinary(file, { folder } = {}) {
  const config = cloudinarySettings();
  if (!config.configured) return null;

  const buffer = await readFile(file.path);
  const targetFolder = folder || config.folder;
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash('sha1')
    .update(`folder=${targetFolder}&timestamp=${timestamp}${config.apiSecret}`)
    .digest('hex');

  const body = new FormData();
  body.append('file', new Blob([buffer], { type: file.mimetype || 'application/octet-stream' }), file.originalname || 'upload');
  body.append('api_key', config.apiKey);
  body.append('timestamp', String(timestamp));
  body.append('folder', targetFolder);
  body.append('signature', signature);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`, {
    method: 'POST',
    body,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.error?.message || `Cloudinary responded ${response.status}.`);
  }
  return {
    url: payload.secure_url,
    publicId: payload.public_id,
    width: payload.width,
    height: payload.height,
    bytes: payload.bytes,
  };
}

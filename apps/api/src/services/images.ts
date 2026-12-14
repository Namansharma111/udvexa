import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env';
import { AppError } from '../utils/http';

const configured = Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
if (configured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME, api_key: env.CLOUDINARY_API_KEY, api_secret: env.CLOUDINARY_API_SECRET, secure: true,
  });
}

export async function uploadImage(buffer: Buffer): Promise<string> {
  if (!configured) {
    throw new AppError(503, 'UPLOADS_NOT_CONFIGURED', 'Image uploads are not set up yet. Add the Cloudinary keys to .env, or paste an image link instead.');
  }
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      { folder: 'udvexa', resource_type: 'image', allowed_formats: ['jpg', 'png', 'webp'], transformation: { width: 1600, crop: 'limit', quality: 'auto' } },
      (error, result) => {
        if (result) return resolve(result.secure_url);
        console.error('Cloudinary upload failed:', error);
        reject(new AppError(502, 'UPLOAD_ERROR', 'The image could not be uploaded. Check that it is a valid JPG, PNG or WebP.'));
      },
    ).end(buffer);
  });
}

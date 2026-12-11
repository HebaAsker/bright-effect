import { v2 as cloudinary } from 'cloudinary';
import { env } from '../../../config/env';
import type { StorageProvider, StoredFile, UploadOptions } from './storageProvider';

/**
 * Production provider. Credentials come from the environment only; if they are
 * missing the provider refuses to construct, so a misconfigured deployment
 * fails at boot instead of at the first upload.
 */
export class CloudinaryStorageProvider implements StorageProvider {
  readonly name = 'cloudinary' as const;

  constructor() {
    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = env;

    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
      throw new Error(
        'STORAGE_PROVIDER is cloudinary but CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY or CLOUDINARY_API_SECRET is missing',
      );
    }

    cloudinary.config({
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_API_SECRET,
      secure: true,
    });
  }

  async upload(buffer: Buffer, options: UploadOptions): Promise<StoredFile> {
    const folder = `${env.CLOUDINARY_FOLDER}/${options.folder}`;

    const result = await new Promise<Record<string, unknown>>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder, resource_type: 'image', use_filename: true, unique_filename: true },
        (error, uploaded) => {
          if (error || !uploaded) {
            reject(error ?? new Error('Cloudinary returned no result'));
            return;
          }
          resolve(uploaded as unknown as Record<string, unknown>);
        },
      );
      stream.end(buffer);
    });

    return {
      provider: 'cloudinary',
      publicId: String(result.public_id),
      url: String(result.url),
      secureUrl: String(result.secure_url),
      format: String(result.format ?? ''),
      bytes: Number(result.bytes ?? buffer.byteLength),
      width: typeof result.width === 'number' ? result.width : null,
      height: typeof result.height === 'number' ? result.height : null,
    };
  }

  async remove(publicId: string): Promise<void> {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  }
}

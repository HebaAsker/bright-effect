import { randomBytes } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../../config/env';
import type { StorageProvider, StoredFile, UploadOptions } from './storageProvider';

/**
 * Development provider: writes files under MEDIA_LOCAL_DIR and serves them from
 * /api/v1/media/file. It exists so the media module can be built and tested
 * without Cloudinary credentials; it is not meant for production.
 */
export class LocalStorageProvider implements StorageProvider {
  readonly name = 'local' as const;

  private readonly root = path.resolve(process.cwd(), env.MEDIA_LOCAL_DIR);

  async upload(buffer: Buffer, options: UploadOptions): Promise<StoredFile> {
    const extension = path.extname(options.filename) || '.bin';
    const folder = options.folder.replace(/[^a-z0-9/_-]/gi, '');
    const publicId = `${folder}/${randomBytes(8).toString('hex')}${extension}`;
    const target = path.join(this.root, publicId);

    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, buffer);

    const url = `${env.MEDIA_PUBLIC_BASE_URL}/api/v1/media/file/${publicId}`;

    return {
      provider: 'local',
      publicId,
      url,
      secureUrl: url,
      format: extension.replace('.', ''),
      bytes: buffer.byteLength,
      width: null,
      height: null,
    };
  }

  async remove(publicId: string): Promise<void> {
    const target = path.join(this.root, publicId);
    if (!target.startsWith(this.root)) {
      throw new Error('Refusing to delete a file outside the media directory');
    }
    await unlink(target).catch(() => undefined);
  }

  resolve(publicId: string): string {
    const target = path.join(this.root, publicId);
    if (!target.startsWith(this.root)) {
      throw new Error('Refusing to read a file outside the media directory');
    }
    return target;
  }
}

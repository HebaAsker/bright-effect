export interface UploadOptions {
  /** Logical folder, for example "projects/covers". */
  folder: string;
  filename: string;
}

export interface StoredFile {
  provider: 'local' | 'cloudinary';
  publicId: string;
  url: string;
  secureUrl: string;
  format: string;
  bytes: number;
  width: number | null;
  height: number | null;
}

/**
 * The only thing the media module knows about storage. Swapping Cloudinary for
 * another provider means one new implementation of this interface.
 */
export interface StorageProvider {
  readonly name: 'local' | 'cloudinary';
  upload(buffer: Buffer, options: UploadOptions): Promise<StoredFile>;
  remove(publicId: string): Promise<void>;
}

import { env } from '../../../config/env';
import type { StorageProvider } from './storageProvider';
import { LocalStorageProvider } from './localStorageProvider';
import { CloudinaryStorageProvider } from './cloudinaryStorageProvider';

let instance: StorageProvider | null = null;

export function getStorageProvider(): StorageProvider {
  if (!instance) {
    instance =
      env.STORAGE_PROVIDER === 'cloudinary'
        ? new CloudinaryStorageProvider()
        : new LocalStorageProvider();
  }
  return instance;
}

export function getLocalStorageProvider(): LocalStorageProvider | null {
  const provider = getStorageProvider();
  return provider instanceof LocalStorageProvider ? provider : null;
}

export type { StorageProvider, StoredFile, UploadOptions } from './storageProvider';

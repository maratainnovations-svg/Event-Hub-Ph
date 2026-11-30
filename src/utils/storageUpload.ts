import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '../firebase';
import {
  ensureSparkFirestoreSafeJpeg,
  type RecentWorkProcessedImage,
} from './imageCompress';

// Cache Storage probe outcome per session so Spark Plan users without a Blaze Storage bucket
// never wait repeatedly for upload timeouts across batches.
let storageUnavailableForSession = false;

export async function uploadSupplierAsset(
  path: string,
  blob: Blob,
  fallbackDataUrl: string,
  canUseStorage = true
): Promise<{ url: string; storedInFirebaseStorage: boolean }> {
  if (!canUseStorage || storageUnavailableForSession) {
    return { url: fallbackDataUrl, storedInFirebaseStorage: false };
  }
  try {
    const storageRef = ref(storage, path);
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Storage upload timed out')), 4500)
    );
    await Promise.race([
      uploadBytes(storageRef, blob, { contentType: blob.type || 'image/jpeg' }),
      timeoutPromise,
    ]);
    const url = await getDownloadURL(storageRef);
    return { url, storedInFirebaseStorage: true };
  } catch (err) {
    storageUnavailableForSession = true;
    console.warn('Firebase Storage unavailable, using Spark-optimized inline JPEG fallback:', err);
    return { url: fallbackDataUrl, storedInFirebaseStorage: false };
  }
}

export async function uploadRecentWorkAssets(params: {
  supplierId: string;
  slot: number;
  ownerUid: string;
  processed: RecentWorkProcessedImage;
  canUseStorage?: boolean;
}): Promise<{
  dataUrl: string;
  thumbnailUrl: string;
  storagePath?: string;
  thumbnailStoragePath?: string;
  fileSizeBytes: number;
  storedInFirebaseStorage: boolean;
}> {
  const { supplierId, slot, ownerUid, processed, canUseStorage = true } = params;
  const stamp = Date.now();
  const fullPath = `suppliers/${supplierId}/recent-works/rw_${slot}_${stamp}.jpg`;
  const thumbPath = `suppliers/${supplierId}/recent-works/rw_${slot}_${stamp}_thumb.jpg`;

  if (canUseStorage && !storageUnavailableForSession) {
    try {
      const metadata = {
        contentType: 'image/jpeg',
        customMetadata: {
          ownerUid,
          supplierId,
          slot: String(slot),
        },
      };
      const fullRef = ref(storage, fullPath);
      const thumbRef = ref(storage, thumbPath);
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Storage upload timed out')), 4500)
      );
      await Promise.race([
        Promise.all([
          uploadBytes(fullRef, processed.fullBlob, metadata),
          uploadBytes(thumbRef, processed.thumbBlob, metadata),
        ]),
        timeoutPromise,
      ]);
      const [url, thumbnailUrl] = await Promise.all([
        getDownloadURL(fullRef),
        getDownloadURL(thumbRef),
      ]);
      return {
        dataUrl: url,
        thumbnailUrl,
        storagePath: fullPath,
        thumbnailStoragePath: thumbPath,
        fileSizeBytes: processed.fullBytes,
        storedInFirebaseStorage: true,
      };
    } catch (err) {
      storageUnavailableForSession = true;
      console.warn('Firebase Storage unavailable for Recent Works, falling back to Spark Firestore JPEG:', err);
    }
  }

  // Spark Free Plan inline fallback: guarantee full image + thumbnail fit safely inside 1 MiB Firestore document
  const safeFull = await ensureSparkFirestoreSafeJpeg(processed.fullDataUrl);
  return {
    dataUrl: safeFull.dataUrl,
    thumbnailUrl: processed.thumbDataUrl,
    fileSizeBytes: safeFull.binaryBytes,
    storedInFirebaseStorage: false,
  };
}

export async function deleteSupplierAssetByUrl(url: string | undefined): Promise<void> {
  if (!url || !url.startsWith('https://firebasestorage.googleapis.com')) return;
  try {
    const assetRef = ref(storage, url);
    await deleteObject(assetRef);
  } catch {
    // Ignore already-deleted or permission-restricted objects
  }
}

export async function deleteRecentWorkAssets(item: {
  storagePath?: string;
  thumbnailStoragePath?: string;
  dataUrl?: string;
  thumbnailUrl?: string;
}): Promise<void> {
  const ops: Promise<void>[] = [];
  if (item.storagePath) {
    ops.push(
      deleteObject(ref(storage, item.storagePath)).catch(() => {
        /* ignore missing */
      })
    );
  } else if (item.dataUrl?.startsWith('https://firebasestorage.googleapis.com')) {
    ops.push(deleteSupplierAssetByUrl(item.dataUrl));
  }

  if (item.thumbnailStoragePath) {
    ops.push(
      deleteObject(ref(storage, item.thumbnailStoragePath)).catch(() => {
        /* ignore missing */
      })
    );
  } else if (item.thumbnailUrl?.startsWith('https://firebasestorage.googleapis.com')) {
    ops.push(deleteSupplierAssetByUrl(item.thumbnailUrl));
  }

  if (ops.length > 0) {
    await Promise.all(ops);
  }
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header?.match(/data:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const bin = atob(base64 || '');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

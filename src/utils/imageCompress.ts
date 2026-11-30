const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const ALLOWED_LOGO_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

export async function compressImageFile(
  file: File,
  maxWidth = 900,
  maxBytes = 160000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas not supported.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let quality = 0.82;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > maxBytes && quality > 0.3) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function processBusinessLogoFile(
  file: File,
  maxDim = 512,
  maxOutputBytes = 220000
): Promise<{ blob: Blob; dataUrl: string; ext: 'png' | 'webp' | 'jpg'; width: number; height: number }> {
  if (!ALLOWED_LOGO_TYPES.includes(file.type.toLowerCase())) {
    throw new Error('Business logo must be PNG, JPG, or WebP.');
  }
  if (file.size > MAX_LOGO_BYTES) {
    throw new Error('Business logo exceeds the 5 MB file size limit.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read logo file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid logo image file.'));
      img.onload = () => {
        // Maintain original aspect ratio without cropping or distorting
        const longest = Math.max(img.width, img.height, 1);
        const scale = Math.min(1, maxDim / longest);
        let width = Math.max(1, Math.round(img.width * scale));
        let height = Math.max(1, Math.round(img.height * scale));

        const isPng = file.type.toLowerCase() === 'image/png';
        const isWebp = file.type.toLowerCase() === 'image/webp';
        const mime = isPng ? 'image/png' : isWebp ? 'image/webp' : 'image/jpeg';
        const ext: 'png' | 'webp' | 'jpg' = isPng ? 'png' : isWebp ? 'webp' : 'jpg';

        const drawAndEncode = (w: number, h: number, q: number): string => {
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas not supported.');
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          return mime === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL(mime, q);
        };

        let quality = 0.9;
        let dataUrl = drawAndEncode(width, height, quality);
        if (mime !== 'image/png') {
          while (dataUrl.length > maxOutputBytes && quality > 0.4) {
            quality -= 0.1;
            dataUrl = drawAndEncode(width, height, quality);
          }
        } else {
          // For PNG, reduce resolution proportionally if needed to stay Firestore-safe as fallback
          let shrinkDim = width;
          let shrinkH = height;
          while (dataUrl.length > maxOutputBytes && Math.max(shrinkDim, shrinkH) > 160) {
            shrinkDim = Math.round(shrinkDim * 0.8);
            shrinkH = Math.round(shrinkH * 0.8);
            dataUrl = drawAndEncode(shrinkDim, shrinkH, 1);
          }
          width = shrinkDim;
          height = shrinkH;
        }

        const base64 = dataUrl.split(',')[1] || '';
        const bin = atob(base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const blob = new Blob([bytes], { type: mime });
        resolve({ blob, dataUrl, ext, width, height });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function compressCoverPhotoFile(
  file: File,
  targetWidth = 1280,
  maxBytes = 240000
): Promise<{ blob: Blob; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read cover image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid cover image file.'));
      img.onload = () => {
        // Fit cleanly into a 16:9 landscape frame
        const outW = Math.min(targetWidth, Math.max(640, img.width));
        const outH = Math.round((outW * 9) / 16);
        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas not supported.'));
          return;
        }
        const srcRatio = img.width / Math.max(img.height, 1);
        const dstRatio = outW / outH;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (srcRatio > dstRatio) {
          sw = img.height * dstRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / dstRatio;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

        let quality = 0.84;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > maxBytes && quality > 0.35) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        const base64 = dataUrl.split(',')[1] || '';
        const bin = atob(base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        resolve({ blob: new Blob([bytes], { type: 'image/jpeg' }), dataUrl });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const MAX_RECENT_WORK_BYTES = 512000; // 500 KB strict post-compression cap
export const SPARK_INLINE_RECENT_WORK_BYTES = 420000; // Fits Firestore 1 MiB limit cleanly with base64 + thumbnail

export interface RecentWorkProcessedImage {
  fullBlob: Blob;
  fullDataUrl: string;
  fullBytes: number;
  thumbBlob: Blob;
  thumbDataUrl: string;
  thumbBytes: number;
  width: number;
  height: number;
  contentHash: string;
  fileName: string;
  originalBytes: number;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array<ArrayBuffer> {
  const base64 = dataUrl.split(',')[1] || '';
  const bin = atob(base64);
  const buffer = new ArrayBuffer(bin.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function canvasEncodeJpeg(
  img: HTMLImageElement,
  targetLongest: number,
  quality: number
): { dataUrl: string; bytes: Uint8Array<ArrayBuffer>; width: number; height: number } {
  const longest = Math.max(img.width, img.height, 1);
  const scale = Math.min(1, targetLongest / longest);
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas image processing is not supported on this device.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const bytes = dataUrlToUint8Array(dataUrl);
  return { dataUrl, bytes, width, height };
}

async function computeBufferSha256Hex(buffer: ArrayBuffer): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic fingerprint if crypto.subtle is unavailable
  const view = new Uint8Array(buffer);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < view.length; i += Math.max(1, Math.floor(view.length / 4096))) {
    h1 ^= view[i];
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= view[i] + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}${view.length.toString(16).padStart(8, '0')}`;
}

export async function validateRecentWorkJpegFile(file: File): Promise<ArrayBuffer> {
  const lowerName = file.name.toLowerCase();
  const hasValidExt = lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg');
  const hasValidMime = file.type.toLowerCase() === 'image/jpeg';

  if (!hasValidExt || !hasValidMime) {
    throw new Error(
      `"${file.name}" rejected: only JPEG photos (.jpg or .jpeg with image/jpeg type) are allowed.`
    );
  }

  const buffer = await file.arrayBuffer();
  const header = new Uint8Array(buffer.slice(0, 4));
  // JPEG magic signature: FF D8 FF
  if (header.length < 3 || header[0] !== 0xff || header[1] !== 0xd8 || header[2] !== 0xff) {
    throw new Error(
      `"${file.name}" rejected: file contents do not match a valid JPEG image.`
    );
  }

  return buffer;
}

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode JPEG image.'));
    };
    img.src = objectUrl;
  });
}

export async function compressRecentWorkJpeg(
  file: File,
  options?: { maxBytes?: number; maxDimension?: number; thumbWidth?: number }
): Promise<RecentWorkProcessedImage> {
  const maxBytes = options?.maxBytes ?? MAX_RECENT_WORK_BYTES;
  const maxDimension = options?.maxDimension ?? 1600;
  const thumbWidth = options?.thumbWidth ?? 420;

  const originalBuffer = await validateRecentWorkJpegFile(file);
  const contentHash = await computeBufferSha256Hex(originalBuffer);
  const img = await loadImageFromBlob(new Blob([originalBuffer], { type: 'image/jpeg' }));

  const dimensionSteps = [maxDimension, Math.min(maxDimension, 1360), Math.min(maxDimension, 1120), 960];
  const qualitySteps = [0.88, 0.8, 0.72, 0.64, 0.56, 0.48];

  let bestFull: { dataUrl: string; bytes: Uint8Array<ArrayBuffer>; width: number; height: number } | null = null;
  for (const dim of dimensionSteps) {
    for (const q of qualitySteps) {
      const candidate = canvasEncodeJpeg(img, dim, q);
      if (candidate.bytes.byteLength <= maxBytes) {
        bestFull = candidate;
        break;
      }
    }
    if (bestFull) break;
  }

  if (!bestFull) {
    throw new Error(
      `"${file.name}" could not be compressed under 500 KB while preserving photo clarity. Please use a smaller JPEG.`
    );
  }

  let thumb = canvasEncodeJpeg(img, thumbWidth, 0.74);
  if (thumb.bytes.byteLength > 48000) {
    thumb = canvasEncodeJpeg(img, Math.min(thumbWidth, 340), 0.62);
  }

  return {
    fullBlob: new Blob([bestFull.bytes], { type: 'image/jpeg' }),
    fullDataUrl: bestFull.dataUrl,
    fullBytes: bestFull.bytes.byteLength,
    thumbBlob: new Blob([thumb.bytes], { type: 'image/jpeg' }),
    thumbDataUrl: thumb.dataUrl,
    thumbBytes: thumb.bytes.byteLength,
    width: bestFull.width,
    height: bestFull.height,
    contentHash,
    fileName: file.name,
    originalBytes: file.size,
  };
}

export async function ensureSparkFirestoreSafeJpeg(
  dataUrl: string,
  maxBinaryBytes = SPARK_INLINE_RECENT_WORK_BYTES
): Promise<{ dataUrl: string; binaryBytes: number }> {
  const existingBytes = dataUrlToUint8Array(dataUrl);
  if (existingBytes.byteLength <= maxBinaryBytes) {
    return { dataUrl, binaryBytes: existingBytes.byteLength };
  }
  const img = await loadImageFromBlob(new Blob([existingBytes], { type: 'image/jpeg' }));
  const dims = [1280, 1080, 900];
  const qualities = [0.76, 0.66, 0.56, 0.46];
  for (const dim of dims) {
    for (const q of qualities) {
      const candidate = canvasEncodeJpeg(img, dim, q);
      if (candidate.bytes.byteLength <= maxBinaryBytes) {
        return { dataUrl: candidate.dataUrl, binaryBytes: candidate.bytes.byteLength };
      }
    }
  }
  throw new Error('Photo exceeds Spark-safe document limit after compression.');
}


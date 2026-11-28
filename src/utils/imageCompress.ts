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

export async function readVideoThumbnailOrUrl(file: File): Promise<{ dataUrl: string; canPersist: boolean }> {
  return new Promise((resolve, reject) => {
    // Firestore document limit is 1MB; small videos (<300KB) can be persisted as data URLs,
    // larger videos use an object URL for session preview.
    if (file.size <= 280000) {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read video file.'));
      reader.onload = () => resolve({ dataUrl: String(reader.result), canPersist: true });
      reader.readAsDataURL(file);
    } else {
      resolve({ dataUrl: URL.createObjectURL(file), canPersist: false });
    }
  });
}

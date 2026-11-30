/**
 * Compress an uploaded image File into a lightweight base64 data URL
 * so it stays well within Vercel API payload limits (4.5MB) and syncs fast via Neon Postgres.
 */
export function compressImageFile(
  file: File,
  options: { maxWidth?: number; maxHeight?: number; preserveAlpha?: boolean; quality?: number } = {}
): Promise<string> {
  const {
    maxWidth = 1920,
    maxHeight = 1080,
    preserveAlpha = false,
    quality = 0.84,
  } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.onload = (ev) => {
      const rawDataUrl = ev.target?.result as string;
      if (!rawDataUrl) {
        reject(new Error('Data gambar kosong'));
        return;
      }

      // Keep SVG as-is
      if (file.type === 'image/svg+xml') {
        resolve(rawDataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        let targetW = img.width;
        let targetH = img.height;

        if (targetW > maxWidth) {
          targetH = Math.round((targetH * maxWidth) / targetW);
          targetW = maxWidth;
        }
        if (targetH > maxHeight) {
          targetW = Math.round((targetW * maxHeight) / targetH);
          targetH = maxHeight;
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }

        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Use WebP (supports transparency & tiny size) or JPEG for backdrops
        const mime = preserveAlpha ? 'image/webp' : 'image/jpeg';
        let compressed = canvas.toDataURL(mime, quality);
        if (!compressed || compressed.length < 32) {
          compressed = canvas.toDataURL('image/png');
        }
        resolve(compressed);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

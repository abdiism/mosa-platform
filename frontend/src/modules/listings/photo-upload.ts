import { MAX_LISTING_PHOTOS } from '@mosa/shared';

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_RAW_FILE_BYTES = 12 * 1024 * 1024;
const MAX_DIMENSION_PX = 960;
const MAX_ENCODED_DATA_URL_CHARS = 520_000;

export interface CompressedPhotoResult {
  dataUrl: string;
  approxKb: number;
}

function loadImageElement(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file.'));
    img.src = objectUrl;
  });
}

/**
 * Compresses and resizes a user-selected product/provider photo in-browser using HTML5 canvas
 * so multi-photo uploads stay fast, crisp, and lightweight on mobile & serverless APIs.
 */
export async function compressListingPhotoFile(file: File): Promise<CompressedPhotoResult> {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    throw new Error('Please upload JPEG, PNG, or WebP images only.');
  }
  if (file.size <= 0 || file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Image file must be under 12 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(img.width, img.height, 1));
    const targetWidth = Math.max(1, Math.round(img.width * scale));
    const targetHeight = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas image processor is unavailable in this browser.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const qualities = [0.84, 0.72, 0.58];
    const formats = ['image/webp', 'image/jpeg'] as const;

    for (const mime of formats) {
      for (const quality of qualities) {
        const candidate = canvas.toDataURL(mime, quality);
        if (
          candidate.startsWith(`data:${mime};base64,`) &&
          candidate.length <= MAX_ENCODED_DATA_URL_CHARS
        ) {
          const approxKb = Math.max(1, Math.round((candidate.length * 0.75) / 1024));
          return { dataUrl: candidate, approxKb };
        }
      }
    }

    throw new Error('Image remains too detailed after compression; please pick a smaller photo.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function validateHttpsPhotoUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500 || /\s/.test(trimmed)) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || !parsed.hostname || parsed.username || parsed.password) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export { MAX_LISTING_PHOTOS };

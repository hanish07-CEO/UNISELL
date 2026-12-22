// Product photo upload to Cloudinary using an unsigned preset.
// The cloud name and preset name are public by design; never put the API secret here.
const CLOUD_NAME = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '').trim();
const UPLOAD_PRESET = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim();

export const isPhotoUploadConfigured = Boolean(CLOUD_NAME && UPLOAD_PRESET);

/** The marketplace files have one main image column and three extra ones. */
export const MAX_PHOTOS = 4;
export const MAX_PHOTO_MB = 10;
/** Amazon's zoom needs roughly this many pixels on the longest side. */
export const GOOD_PHOTO_PX = 1000;

export function parsePhotoLinks(text: string): string[] {
  const links = text.split(/\s+/).filter((s) => /^https?:\/\//i.test(s));
  return [...new Set(links)].slice(0, MAX_PHOTOS);
}

/** Cloudinary converts to JPG when the link ends in .jpg, which every marketplace accepts. */
export function toJpgLink(url: string): string {
  return url.replace(/\.(png|webp|heic|heif|avif|jpeg|jpg)$/i, '.jpg');
}

/** Returns a problem message, or '' if the file is fine to upload. */
export function checkPhotoFile(file: { name: string; type: string; size: number }): string {
  const okType =
    /^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) ||
    (!file.type && /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name));
  if (!okType) return `"${file.name}" isn't a photo we can use. Try JPG, PNG, WebP or HEIC.`;
  if (file.size > MAX_PHOTO_MB * 1024 * 1024) return `"${file.name}" is over ${MAX_PHOTO_MB} MB. Try a smaller one.`;
  return '';
}

export async function uploadPhoto(file: File): Promise<{ url: string; longestSide: number }> {
  if (!isPhotoUploadConfigured) throw new Error('Photo upload is not set up yet.');
  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', UPLOAD_PRESET);
  let res: Response;
  try {
    res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUD_NAME)}/image/upload`, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(60000),
    });
  } catch {
    throw new Error(`"${file.name}" didn't upload. Check your internet and try again.`);
  }
  const data = (await res.json().catch(() => ({}))) as {
    secure_url?: string;
    width?: number;
    height?: number;
    error?: { message?: string };
  };
  if (!res.ok || !data.secure_url) {
    console.warn('Cloudinary upload failed:', res.status, data.error?.message);
    throw new Error(`"${file.name}" didn't upload: ${data.error?.message || `error ${res.status}`}`);
  }
  return {
    url: toJpgLink(data.secure_url),
    longestSide: Math.max(data.width || 0, data.height || 0),
  };
}

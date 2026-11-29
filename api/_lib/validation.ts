const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateUploadedFile(mimeType?: string, base64Data?: string): { valid: boolean; error?: string } {
  if (!mimeType || !base64Data) {
    return { valid: false, error: 'Missing file mimeType or base64 payload.' };
  }
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return { valid: false, error: 'Unsupported file type. Allowed: PDF, PNG, JPEG, WEBP.' };
  }
  const approxBytes = Math.ceil((base64Data.length * 3) / 4);
  if (approxBytes > MAX_UPLOAD_BYTES) {
    return { valid: false, error: 'File exceeds the 10 MB size limit.' };
  }
  return { valid: true };
}

export function isSafePublicUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      host.endsWith('.local') ||
      host === '[::1]'
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function sanitizeTextInput(text: unknown, maxLen = 18000): string {
  if (typeof text !== 'string') return '';
  return text.trim().slice(0, maxLen);
}

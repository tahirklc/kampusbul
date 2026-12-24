const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

const LOOKUP = new Uint8Array(256);
for (let i = 0; i < CHARS.length; i += 1) {
  LOOKUP[CHARS.charCodeAt(i)] = i;
}

/**
 * Pure TypeScript Base64 -> ArrayBuffer decoder.
 * Reliable across React Native (Hermes / JSC) and Web for Supabase Storage uploads.
 */
export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const clean = base64.replace(/[^A-Za-z0-9+/=]/g, '');
  let bufferLength = Math.floor((clean.length * 3) / 4);

  if (clean.endsWith('==')) {
    bufferLength -= 2;
  } else if (clean.endsWith('=')) {
    bufferLength -= 1;
  }

  const bytes = new Uint8Array(bufferLength);
  let p = 0;

  for (let i = 0; i < clean.length; i += 4) {
    const encoded1 = LOOKUP[clean.charCodeAt(i)];
    const encoded2 = LOOKUP[clean.charCodeAt(i + 1)];
    const encoded3 = LOOKUP[clean.charCodeAt(i + 2)];
    const encoded4 = LOOKUP[clean.charCodeAt(i + 3)];

    if (p < bufferLength) {
      bytes[p++] = (encoded1 << 2) | (encoded2 >> 4);
    }
    if (p < bufferLength) {
      bytes[p++] = ((encoded2 & 15) << 4) | (encoded3 >> 2);
    }
    if (p < bufferLength) {
      bytes[p++] = ((encoded3 & 3) << 6) | (encoded4 & 63);
    }
  }

  return bytes.buffer;
}

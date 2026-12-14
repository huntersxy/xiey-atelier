const CIPHER_PREFIX = 'v1';
const KEY_SALT = new TextEncoder().encode('xiey-atelier-admin-secrets-v1');
const PBKDF2_ITERATIONS = 100_000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> | undefined {
  if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    return undefined;
  }
  const bytes = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

async function deriveAesKey(masterSecret: string): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(masterSecret),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: KEY_SALT,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptSecret(plaintext: string, masterSecret: string): Promise<string> {
  const key = await deriveAesKey(masterSecret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded),
  );
  return `${CIPHER_PREFIX}:${bytesToHex(iv)}:${bytesToHex(ciphertext)}`;
}

export async function decryptSecret(
  encoded: string,
  masterSecret: string,
): Promise<string | undefined> {
  const parts = encoded.split(':');
  if (parts.length !== 3 || parts[0] !== CIPHER_PREFIX) {
    return undefined;
  }
  const ivHex = parts[1];
  const dataHex = parts[2];
  if (ivHex === undefined || dataHex === undefined) {
    return undefined;
  }
  const iv = hexToBytes(ivHex);
  const data = hexToBytes(dataHex);
  if (iv?.byteLength !== 12 || data === undefined) {
    return undefined;
  }

  try {
    const key = await deriveAesKey(masterSecret);
    const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
    return new TextDecoder().decode(decrypted);
  } catch {
    return undefined;
  }
}

export function maskSecret(secret: string): string {
  const trimmed = secret.trim();
  if (trimmed.length <= 6) {
    return '••••••';
  }
  return `••••${trimmed.slice(-4)}`;
}

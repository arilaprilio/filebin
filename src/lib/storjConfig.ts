import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { db, ADMIN_COLLECTION } from '@/lib/firebase';

export interface StorjCredentials {
  id: string;
  endpoint: string;
  region: string;
  bucket: string;
  accessKey: string;
  secretKey: string;
  updatedAt: string;
}

export const LEGACY_STORAGE_ID = 'legacy';
const DOC_ID = 'storj';
const CACHE_TTL_MS = 5000;

interface StoredSettings {
  activeId: string;
  profiles: Record<string, string>; // profile id -> AES-GCM encrypted credentials
}

let cache: { value: StoredSettings; expiresAt: number } | null = null;

function encryptionKeys(): Buffer[] {
  const keys = [process.env.ADMIN_SETTINGS_SECRET, process.env.ADMIN_PASSWORD]
    .filter((value): value is string => Boolean(value && value.trim().length > 0))
    .map(value => createHash('sha256').update(value).digest());
  if (keys.length === 0) {
    throw new Error('ADMIN_SETTINGS_SECRET atau ADMIN_PASSWORD belum dikonfigurasi');
  }
  return keys;
}

function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKeys()[0], iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, encrypted].map(b => b.toString('base64url')).join('.');
}

function decrypt(payload: string): string {
  const [iv, tag, data] = payload.split('.');
  if (!iv || !tag || !data) throw new Error('Invalid encrypted settings');

  // Also try the legacy ADMIN_PASSWORD-derived key so profiles saved
  // before ADMIN_SETTINGS_SECRET was introduced remain readable.
  for (const key of encryptionKeys()) {
    try {
      const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'));
      decipher.setAuthTag(Buffer.from(tag, 'base64url'));
      return Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8');
    } catch {
      // Try the next key candidate.
    }
  }
  throw new Error('Storage settings encryption key tidak cocok');
}

export function envStorageProfile(): StorjCredentials {
  return {
    id: LEGACY_STORAGE_ID,
    endpoint: process.env.STORJ_ENDPOINT || 'https://gateway.storjshare.io',
    region: process.env.STORJ_REGION || 'us-east-1',
    bucket: process.env.STORJ_BUCKET || 'filebin',
    accessKey: process.env.STORJ_ACCESS_KEY || '',
    secretKey: process.env.STORJ_SECRET_KEY || '',
    updatedAt: '',
  };
}

export function validateStorageInput(input: Partial<StorjCredentials>, requireSecrets = true): string | null {
  if (typeof input.bucket !== 'string' || !/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(input.bucket) || input.bucket.includes('..')) {
    return 'Bucket harus 3-63 karakter: huruf kecil, angka, titik, atau strip';
  }
  try {
    const url = new URL(input.endpoint || '');
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
      return 'Endpoint tidak valid';
    }
  } catch {
    return 'Endpoint harus berupa URL HTTP(S) yang valid';
  }
  if (typeof input.region !== 'string' || !/^[a-z0-9-]{2,32}$/.test(input.region)) {
    return 'Region tidak valid';
  }
  if (requireSecrets) {
    if (typeof input.accessKey !== 'string' || input.accessKey.trim().length < 8) return 'Access key minimal 8 karakter';
    if (typeof input.secretKey !== 'string' || input.secretKey.trim().length < 8) return 'Secret key minimal 8 karakter';
  }
  return null;
}

async function readSettings(): Promise<StoredSettings> {
  if (cache && cache.expiresAt > Date.now()) return cache.value;

  const doc = await db.collection(ADMIN_COLLECTION).doc(DOC_ID).get();
  const data = doc.exists ? doc.data() as Partial<StoredSettings> : {};
  const settings: StoredSettings = {
    activeId: typeof data.activeId === 'string' ? data.activeId : LEGACY_STORAGE_ID,
    profiles: data.profiles && typeof data.profiles === 'object' ? data.profiles : {},
  };

  cache = { value: settings, expiresAt: Date.now() + CACHE_TTL_MS };
  return settings;
}

/** Resolve a profile. Undefined ids are legacy files, pinned to the original .env credentials. */
export async function getStorageProfile(id = LEGACY_STORAGE_ID): Promise<StorjCredentials> {
  const settings = await readSettings();
  if (id === LEGACY_STORAGE_ID && !settings.profiles[LEGACY_STORAGE_ID]) return envStorageProfile();

  const encrypted = settings.profiles[id];
  if (!encrypted) {
    if (id === LEGACY_STORAGE_ID) return envStorageProfile();
    throw new Error('Storage profile tidak ditemukan');
  }
  return JSON.parse(decrypt(encrypted)) as StorjCredentials;
}

export async function getActiveStorageId(): Promise<string> {
  const settings = await readSettings();
  return settings.profiles[settings.activeId] ? settings.activeId : LEGACY_STORAGE_ID;
}

export async function getActiveStorageProfile(): Promise<StorjCredentials> {
  return getStorageProfile(await getActiveStorageId());
}

export async function listStorageProfiles(): Promise<{ id: string; bucket: string; endpoint: string; region: string; updatedAt: string; active: boolean }[]> {
  const settings = await readSettings();
  const activeId = settings.profiles[settings.activeId] ? settings.activeId : LEGACY_STORAGE_ID;
  const ids = new Set([LEGACY_STORAGE_ID, ...Object.keys(settings.profiles)]);

  return Promise.all([...ids].map(async id => {
    const p = id === LEGACY_STORAGE_ID && !settings.profiles[id] ? envStorageProfile() : await getStorageProfile(id);
    return { id: p.id, bucket: p.bucket, endpoint: p.endpoint, region: p.region, updatedAt: p.updatedAt, active: id === activeId };
  }));
}

/** Save a profile after its connection has been tested. Existing secret fields may be left blank on edit. */
export async function saveStorageProfile(input: Partial<StorjCredentials>, requestedId?: string): Promise<StorjCredentials> {
  const settings = await readSettings();
  const id = requestedId && /^[a-zA-Z0-9_-]{1,40}$/.test(requestedId) ? requestedId : `p${Date.now().toString(36)}`;

  if (id === LEGACY_STORAGE_ID) throw new Error('Profil legacy tidak dapat diedit');

  const previous = settings.profiles[id] ? await getStorageProfile(id) : null;
  const merged: StorjCredentials = {
    id,
    endpoint: input.endpoint || previous?.endpoint || '',
    region: input.region || previous?.region || 'us-east-1',
    bucket: input.bucket || previous?.bucket || '',
    accessKey: input.accessKey?.trim() || previous?.accessKey || '',
    secretKey: input.secretKey?.trim() || previous?.secretKey || '',
    updatedAt: new Date().toISOString(),
  };

  const validationError = validateStorageInput(merged);
  if (validationError) throw new Error(validationError);

  // On first custom profile, pin the original env credentials for legacy files.
  if (!settings.profiles[LEGACY_STORAGE_ID]) {
    settings.profiles[LEGACY_STORAGE_ID] = encrypt(JSON.stringify(envStorageProfile()));
  }
  settings.profiles[id] = encrypt(JSON.stringify(merged));
  settings.activeId = id;

  await db.collection(ADMIN_COLLECTION).doc(DOC_ID).set({
    activeId: settings.activeId,
    profiles: settings.profiles,
    updatedAt: merged.updatedAt,
  });
  cache = null;
  return merged;
}

export async function activateStorageProfile(id: string): Promise<void> {
  const settings = await readSettings();
  if (id !== LEGACY_STORAGE_ID && !settings.profiles[id]) throw new Error('Profil tidak ditemukan');
  if (id === LEGACY_STORAGE_ID && !settings.profiles[id]) {
    settings.profiles[LEGACY_STORAGE_ID] = encrypt(JSON.stringify(envStorageProfile()));
  }
  settings.activeId = id;
  await db.collection(ADMIN_COLLECTION).doc(DOC_ID).set(settings, { merge: true });
  cache = null;
}

export async function deleteStorageProfile(id: string): Promise<void> {
  if (id === LEGACY_STORAGE_ID) throw new Error('Profil legacy tidak dapat dihapus');
  const settings = await readSettings();
  if (!settings.profiles[id]) throw new Error('Profil tidak ditemukan');
  if (settings.activeId === id) throw new Error('Nonaktifkan profil ini sebelum menghapusnya');
  delete settings.profiles[id];
  await db.collection(ADMIN_COLLECTION).doc(DOC_ID).set(settings, { merge: true });
  cache = null;
}

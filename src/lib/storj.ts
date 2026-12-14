import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, ListObjectsV2Command, HeadObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getStorageProfile, type StorjCredentials, LEGACY_STORAGE_ID } from '@/lib/storjConfig';

const clients = new Map<string, S3Client>();

function clientCacheKey(profile: StorjCredentials): string {
  return `${profile.id}:${profile.endpoint}:${profile.region}:${profile.bucket}:${profile.accessKey.slice(0, 8)}:${profile.updatedAt}`;
}

function clientFor(profile: StorjCredentials): S3Client {
  const cacheKey = clientCacheKey(profile);
  const existing = clients.get(cacheKey);
  if (existing) return existing;

  const client = new S3Client({
    region: profile.region,
    endpoint: profile.endpoint,
    credentials: { accessKeyId: profile.accessKey, secretAccessKey: profile.secretKey },
    forcePathStyle: true,
  });
  clients.set(cacheKey, client);
  return client;
}

async function resolve(storageId?: string): Promise<StorjCredentials> {
  return getStorageProfile(storageId || LEGACY_STORAGE_ID);
}

export async function uploadToStorj(key: string, body: Buffer | Uint8Array, contentType: string, storageId?: string) {
  const profile = await resolve(storageId);
  return clientFor(profile).send(new PutObjectCommand({ Bucket: profile.bucket, Key: key, Body: body, ContentType: contentType }));
}

export async function getUploadUrl(key: string, contentType: string, contentLength?: number, storageId?: string) {
  const profile = await resolve(storageId);
  const command = new PutObjectCommand({
    Bucket: profile.bucket,
    Key: key,
    ContentType: contentType,
    // Bind the declared size into the signature so the client cannot
    // claim a small file and upload a much larger one.
    ...(typeof contentLength === 'number' && contentLength >= 0 ? { ContentLength: contentLength } : {}),
  });
  return getSignedUrl(clientFor(profile), command, { expiresIn: 3600 });
}

export async function getDownloadUrl(key: string, fileName: string, storageId?: string) {
  const profile = await resolve(storageId);
  // RFC 5987/6266: quote-and-escape the ASCII fallback, plus a UTF-8 form.
  const ascii = fileName.replace(/[^ -~]/g, '_').replace(/["\\]/g, '_');
  const utf8 = encodeURIComponent(fileName);
  const disposition = `attachment; filename="${ascii}"; filename*=UTF-8''${utf8}`;

  const command = new GetObjectCommand({
    Bucket: profile.bucket,
    Key: key,
    ResponseContentDisposition: disposition,
  });
  return getSignedUrl(clientFor(profile), command, { expiresIn: 3600 });
}

export async function getObjectStream(key: string, storageId?: string) {
  const profile = await resolve(storageId);
  return clientFor(profile).send(new GetObjectCommand({ Bucket: profile.bucket, Key: key }));
}

export async function deleteFromStorj(key: string, storageId?: string) {
  const profile = await resolve(storageId);
  return clientFor(profile).send(new DeleteObjectCommand({ Bucket: profile.bucket, Key: key }));
}

export async function listObjects(prefix: string, storageId?: string) {
  const profile = await resolve(storageId);
  return clientFor(profile).send(new ListObjectsV2Command({ Bucket: profile.bucket, Prefix: prefix }));
}

/** Verify that an object exists at the destination and has the expected byte size. */
export async function verifyStorageObject(key: string, expectedSize: number, storageId: string): Promise<boolean> {
  try {
    const profile = await resolve(storageId);
    const result = await clientFor(profile).send(new HeadObjectCommand({ Bucket: profile.bucket, Key: key }));
    return result.ContentLength === expectedSize;
  } catch {
    return false;
  }
}

export function safeStorageError(error: unknown): string {
  const e = error as { name?: string; $metadata?: { httpStatusCode?: number }; message?: string };
  const status = e?.$metadata?.httpStatusCode;
  if (status === 401 || status === 403 || e?.name === 'InvalidAccessKeyId' || e?.name === 'SignatureDoesNotMatch') {
    return 'Akses ditolak. Periksa access key, secret key, dan izin bucket.';
  }
  if (status === 404 || e?.name === 'NoSuchBucket') return 'Bucket tidak ditemukan pada akun ini.';
  if (e?.name === 'InvalidBucketName') return 'Nama bucket tidak valid.';
  if (e?.name === 'NetworkingError' || e?.name === 'TimeoutError' || !status) {
    return 'Tidak dapat terhubung ke Storj. Periksa endpoint dan koneksi.';
  }
  return `Koneksi Storj gagal (${e?.name || `HTTP ${status}`}).`;
}

/** Verify read, write and delete permissions without leaving test objects behind. */
export async function testStorageConnection(profile: StorjCredentials): Promise<{ ok: boolean; error?: string }> {
  const client = clientFor(profile);
  const testKey = `__filebin_healthcheck__/${profile.id}-${Date.now()}`;
  try {
    await client.send(new ListObjectsV2Command({ Bucket: profile.bucket, MaxKeys: 1 }));
    await client.send(new PutObjectCommand({ Bucket: profile.bucket, Key: testKey, Body: new Uint8Array(0), ContentLength: 0 }));
    await client.send(new DeleteObjectCommand({ Bucket: profile.bucket, Key: testKey }));
    return { ok: true };
  } catch (error) {
    // Best-effort cleanup only; never hide the original failure.
    try { await client.send(new DeleteObjectCommand({ Bucket: profile.bucket, Key: testKey })); } catch { /* ignore */ }
    return { ok: false, error: safeStorageError(error) };
  } finally {
    client.destroy();
    clients.delete(clientCacheKey(profile));
  }
}

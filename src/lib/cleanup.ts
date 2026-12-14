import { db, BINS_COLLECTION } from '@/lib/firebase';
import { deleteFromStorj } from '@/lib/storj';
import { invalidateStorageStatusCache } from '@/lib/storageStatus';
import type { Bin } from '@/types';

/**
 * Check whether a bin has expired.
 */
export function isBinExpired(bin: Bin): boolean {
  return new Date(bin.expiresAt).getTime() < Date.now();
}

/**
 * Permanently delete an expired bin: remove all files from Storj,
 * then remove the bin document from Firestore.
 *
 * Called lazily whenever an expired bin is accessed, so storage is
 * reclaimed without requiring an external cron service.
 */
export async function cleanupExpiredBin(bin: Bin): Promise<{ files: number }> {
  let deletedFiles = 0;

  await Promise.all(
    bin.files.map(async (file) => {
      try {
        await deleteFromStorj(file.storjKey, file.storageId);
        deletedFiles++;
      } catch (e) {
        // Storj object may already be gone — not fatal
        console.error(`Cleanup: failed to delete ${file.storjKey}`, e);
      }
    })
  );

  try {
    await db.collection(BINS_COLLECTION).doc(bin.id).delete();
    invalidateStorageStatusCache();
  } catch (e) {
    console.error(`Cleanup: failed to delete bin ${bin.id}`, e);
  }

  console.log(`Lazy cleanup: bin ${bin.id} expired — removed ${deletedFiles} file(s)`);
  return { files: deletedFiles };
}

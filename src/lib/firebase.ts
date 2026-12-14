// Shared Firestore access for Node.js (Vercel) and Cloudflare Workers.
// The REST implementation avoids native/firebase-admin dependencies, so the
// exact same code runs in both environments.

export { db, FieldValue } from './firestoreRest';

export const BINS_COLLECTION = 'bins';
export const FILES_COLLECTION = 'files';
export const ADMIN_COLLECTION = 'admin';

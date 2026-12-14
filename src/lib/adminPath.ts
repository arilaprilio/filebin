const RESERVED_SEGMENTS = new Set([
  'api',
  'b',
  'about',
  'terms',
  'api-docs',
  '_next',
]);

const VALID_ADMIN_PATH = /^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/;

/**
 * Normalize ADMIN_PATH from environment variables.
 * Returns a path without leading/trailing slashes (defaults to "admin").
 */
export function getAdminPath(): string {
  const raw = (process.env.ADMIN_PATH || '').trim().replace(/^\/+|\/+$/g, '');
  if (!raw || raw === 'admin') return 'admin';
  if (!VALID_ADMIN_PATH.test(raw)) return 'admin';

  const firstSegment = raw.split('/')[0].toLowerCase();
  if (RESERVED_SEGMENTS.has(firstSegment)) return 'admin';

  return raw;
}

/**
 * Derive the admin API base URL on the client from the current page pathname,
 * so ADMIN_PATH is never bundled into client JavaScript.
 */
export function getAdminApiBase(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '') || '/admin';
  if (clean === '/admin') return '/api/admin';
  return `${clean}/api`;
}

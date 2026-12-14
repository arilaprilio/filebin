import { customAlphabet } from 'nanoid';
import {
  Image, Video, Music, FileText, Archive, Code2,
  Table, Presentation, FileCheck, File
} from 'lucide-react';
import { type ReactNode, createElement } from 'react';

// Generate readable bin IDs (e.g., "sunny-fox-42")
const adjectives = [
  'swift', 'brave', 'calm', 'bold', 'cool', 'fair', 'keen', 'warm',
  'wild', 'pure', 'soft', 'deep', 'true', 'wise', 'free', 'glad',
  'nice', 'pink', 'blue', 'gold', 'epic', 'mega', 'tiny', 'cozy',
  'lazy', 'busy', 'easy', 'fast', 'slow', 'loud', 'dark', 'pale',
];

const nouns = [
  'fox', 'owl', 'cat', 'dog', 'bee', 'bat', 'elk', 'yak',
  'ant', 'emu', 'cod', 'ray', 'jay', 'hen', 'ram', 'eel',
  'pug', 'kit', 'cub', 'doe', 'orb', 'gem', 'dot', 'arc',
  'box', 'cup', 'key', 'map', 'pin', 'sun', 'sky', 'dew',
];

const nanoid = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 6);

export function generateBinId(): string {
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const suffix = nanoid(4);
  return `${adj}${noun}${suffix}`;
}

export function generateFileId(): string {
  return nanoid(12);
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeUntilExpiry(expiresAt: string): string {
  const now = new Date();
  const expiry = new Date(expiresAt);
  const diff = expiry.getTime() - now.getTime();

  if (diff <= 0) return 'Expired';

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h left`;

  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${minutes}m left`;
}

export function getFileIcon(type: string): ReactNode {
  const size = 22;
  const cls = 'flex-shrink-0';
  if (type.startsWith('image/')) return createElement(Image, { size, className: cls });
  if (type.startsWith('video/')) return createElement(Video, { size, className: cls });
  if (type.startsWith('audio/')) return createElement(Music, { size, className: cls });
  if (type.includes('pdf')) return createElement(FileText, { size, className: cls });
  if (type.includes('zip') || type.includes('rar') || type.includes('tar') || type.includes('gz')) return createElement(Archive, { size, className: cls });
  if (type.includes('text') || type.includes('json') || type.includes('xml') || type.includes('javascript') || type.includes('css') || type.includes('html')) return createElement(Code2, { size, className: cls });
  if (type.includes('spreadsheet') || type.includes('excel') || type.includes('csv')) return createElement(Table, { size, className: cls });
  if (type.includes('presentation') || type.includes('powerpoint')) return createElement(Presentation, { size, className: cls });
  if (type.includes('document') || type.includes('word')) return createElement(FileCheck, { size, className: cls });
  return createElement(File, { size, className: cls });
}

// Default bin expiry: 7 days
export const BIN_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;
export const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500MB
export const MAX_FILES_PER_BIN = 100;

const MAX_FILE_NAME_LEN = 180;

/**
 * Normalize an untrusted file name before it is stored or echoed into
 * an S3 key / Content-Disposition header.
 *
 * Strips path components, control characters and quotes, trims leading
 * dots (avoids ".." lookalikes) and caps the length.
 */
export function sanitizeFileName(raw: unknown): string {
  if (typeof raw !== 'string') return 'file';

  // keep only the final path component (both separators)
  const base = raw.split(/[\\/]/).pop() || '';

  let name = base
    // drop control chars + DEL
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, '')
    // drop chars that break header parsing or routing
    .replace(/["'`;<>|]/g, '')
    // no leading dots (.. traversal lookalike / hidden files)
    .replace(/^\.+/, '')
    .trim();

  if (name.length > MAX_FILE_NAME_LEN) {
    // preserve the extension when truncating
    const dot = name.lastIndexOf('.');
    const ext = dot > name.length - 12 && dot > 0 ? name.slice(dot) : '';
    name = name.slice(0, MAX_FILE_NAME_LEN - ext.length) + ext;
  }

  return name || 'file';
}

/**
 * Validate a client-supplied content type. Falls back to a safe default.
 */
export function sanitizeContentType(raw: unknown): string {
  if (typeof raw !== 'string') return 'application/octet-stream';
  // RFC-ish token charset only; rejects CRLF / quotes / semicolon params
  if (!/^[A-Za-z0-9!#$%&*+.^_|~-]+\/[A-Za-z0-9!#$%&*+.^_|~-]+$/.test(raw.trim())) {
    return 'application/octet-stream';
  }
  return raw.trim();
}

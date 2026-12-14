export interface BinFile {
  id: string;
  name: string;
  size: number;
  type: string;
  storjKey: string;
  /** Storage profile used at upload time; keeps old bins working after rotation. */
  storageId?: string;
  checksum?: string;
  uploadedAt: string;
  expiresAt: string;
  downloads: number;
}

export interface StorageProfile {
  id: string;
  bucket: string;
  endpoint: string;
  region: string;
  updatedAt: string;
  active: boolean;
  /** UI only: whether a secret is already stored server-side. */
  hasCredentials: boolean;
}

export interface Bin {
  id: string;
  files: BinFile[];
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  totalSize: number;
  fileCount: number;
  approved: boolean;
  readonly: boolean;
  ownerKey: string;
}

export interface UploadProgress {
  fileId: string;
  fileName: string;
  progress: number;
  status: 'pending' | 'uploading' | 'done' | 'error';
  error?: string;
}

export interface AdminStats {
  totalBins: number;
  totalFiles: number;
  totalSize: number;
  activeBins: number;
  expiredBins: number;
}

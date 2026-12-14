// Firestore REST client that works in both Node.js (Vercel) and Cloudflare Workers.
// It uses a service-account JWT exchanged for an OAuth access token via Web Crypto.

type Data = Record<string, unknown>;
type FirestoreValue = Record<string, unknown>;

interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

const API_ROOT = 'https://firestore.googleapis.com/v1';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/datastore';

let cachedToken: { token: string; expiresAt: number } | null = null;
let cachedAccount: ServiceAccount | null = null;

function serviceAccount(): ServiceAccount {
  if (cachedAccount) return cachedAccount;
  let account: Partial<ServiceAccount>;
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT) as Partial<ServiceAccount>;
  } else {
    account = {
      project_id: process.env.FIREBASE_PROJECT_ID,
      client_email: process.env.FIREBASE_CLIENT_EMAIL,
      private_key: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
    };
  }
  if (!account.project_id || !account.client_email || !account.private_key) {
    throw new Error('Firestore service account belum lengkap');
  }
  cachedAccount = account as ServiceAccount;
  return cachedAccount;
}

function base64Url(input: string | ArrayBuffer | Uint8Array): string {
  let binary = '';
  if (typeof input === 'string') {
    binary = input;
  } else {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    for (const byte of bytes) binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const base64 = pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, '');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

async function accessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.token;
  const account = serviceAccount();
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = base64Url(JSON.stringify({
    iss: account.client_email,
    scope: SCOPE,
    aud: TOKEN_URL,
    iat: now,
    exp: now + 3600,
  }));
  const unsigned = `${header}.${claims}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(account.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${base64Url(signature)}`,
    }),
  });
  const data = await response.json() as { access_token?: string; expires_in?: number; error_description?: string };
  if (!response.ok || !data.access_token) {
    throw new Error(`Autentikasi Firestore gagal: ${data.error_description || `HTTP ${response.status}`}`);
  }
  cachedToken = { token: data.access_token, expiresAt: Date.now() + (data.expires_in || 3600) * 1000 };
  return cachedToken.token;
}

function documentsRoot(): string {
  return `${API_ROOT}/projects/${serviceAccount().project_id}/databases/(default)/documents`;
}

function encodeValue(value: unknown): FirestoreValue {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    return Number.isInteger(value) && Number.isSafeInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  }
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encodeValue) } };
  if (typeof value === 'object') {
    return { mapValue: { fields: encodeDocument(value as Data) } };
  }
  return { stringValue: String(value) };
}

function decodeValue(value: FirestoreValue): unknown {
  if ('nullValue' in value) return null;
  if ('stringValue' in value || 'timestampValue' in value) return value.stringValue ?? value.timestampValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('arrayValue' in value) {
    const array = value.arrayValue as { values?: FirestoreValue[] };
    return (array.values || []).map(decodeValue);
  }
  if ('mapValue' in value) {
    const map = value.mapValue as { fields?: Record<string, FirestoreValue> };
    return decodeDocument(map.fields || {});
  }
  return null;
}

function encodeDocument(data: Data): Record<string, FirestoreValue> {
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, encodeValue(value)]));
}

function decodeDocument(fields: Record<string, FirestoreValue>): Data {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decodeValue(value)]));
}

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await accessToken();
  const response = await fetch(`${documentsRoot()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Firestore HTTP ${response.status}: ${text.slice(0, 250)}`);
  }
  return response;
}

function docName(collection: string, id: string): string {
  return `projects/${serviceAccount().project_id}/databases/(default)/documents/${collection}/${id}`;
}

interface Snapshot {
  exists: boolean;
  id: string;
  data<T = any>(): T;
}

class RestDocument {
  constructor(public collection: string, public id: string) {}

  async get(): Promise<Snapshot> {
    const response = await fetch(`${documentsRoot()}/${this.collection}/${this.id}`, {
      headers: { Authorization: `Bearer ${await accessToken()}` },
    });
    if (response.status === 404) return { exists: false, id: this.id, data: <T = any>(): T => undefined as T };
    if (!response.ok) throw new Error(`Firestore HTTP ${response.status}`);
    const data = await response.json() as { fields?: Record<string, FirestoreValue> };
    return {
      exists: true,
      id: this.id,
      data: <T = any>(): T => decodeDocument(data.fields || {}) as T,
    };
  }

  async set<T extends object>(data: T, options?: { merge?: boolean }) {
    const params = options?.merge
      ? `?${Object.keys(data).map(key => `updateMask.fieldPaths=${encodeURIComponent(key)}`).join('&')}`
      : '';
    await request(`/${this.collection}/${this.id}${params}`, {
      method: 'PATCH',
      body: JSON.stringify({ fields: encodeDocument(data as Data) }),
    });
  }

  async update(data: Data) {
    const normal: Data = {};
    const transforms: Data[] = [];
    for (const [field, value] of Object.entries(data)) {
      const sentinel = value as { __fieldTransform?: string; value?: unknown; elements?: unknown[] };
      if (sentinel?.__fieldTransform === 'increment') {
        transforms.push({ fieldPath: field, increment: encodeValue(sentinel.value) });
      } else if (sentinel?.__fieldTransform === 'arrayUnion') {
        transforms.push({ fieldPath: field, appendMissingElements: { values: (sentinel.elements || []).map(encodeValue) } });
      } else {
        normal[field] = value;
      }
    }
    const normalFields = encodeDocument(normal);
    const name = docName(this.collection, this.id);
    const write: Data = {};
    if (Object.keys(normalFields).length) {
      write.update = { name, fields: normalFields };
      write.updateMask = { fieldPaths: Object.keys(normalFields) };
      if (transforms.length) write.updateTransforms = transforms;
    } else {
      write.transform = { document: name, fieldTransforms: transforms };
    }
    await request(':commit', { method: 'POST', body: JSON.stringify({ writes: [write] }) });
  }

  async delete() {
    await request(`/${this.collection}/${this.id}`, { method: 'DELETE' });
  }
}

class RestQuery {
  private filters: { field: string; op: string; value: unknown }[] = [];
  private order?: { field: string; direction: string };
  private max?: number;

  constructor(private collection: string) {}

  where(field: string, op: string, value: unknown) {
    const operators: Record<string, string> = {
      '<': 'LESS_THAN',
      '<=': 'LESS_THAN_OR_EQUAL',
      '>': 'GREATER_THAN',
      '>=': 'GREATER_THAN_OR_EQUAL',
      '==': 'EQUAL',
      '!=': 'NOT_EQUAL',
      'array-contains': 'ARRAY_CONTAINS',
      'array-contains-any': 'ARRAY_CONTAINS_ANY',
      in: 'IN',
      'not-in': 'NOT_IN',
    };
    this.filters.push({ field, op: operators[op] || op, value });
    return this;
  }

  orderBy(field: string, direction: 'asc' | 'desc' = 'asc') {
    this.order = { field, direction: direction === 'desc' ? 'DESCENDING' : 'ASCENDING' };
    return this;
  }

  limit(value: number) {
    this.max = value;
    return this;
  }

  async get() {
    const structuredQuery: Data = { from: [{ collectionId: this.collection }] };
    if (this.filters.length) {
      structuredQuery.where = this.filters.length === 1
        ? { fieldFilter: { field: { fieldPath: this.filters[0].field }, op: this.filters[0].op, value: encodeValue(this.filters[0].value) } }
        : { compositeFilter: { op: 'AND', filters: this.filters.map(f => ({ fieldFilter: { field: { fieldPath: f.field }, op: f.op, value: encodeValue(f.value) } })) } };
    }
    if (this.order) structuredQuery.orderBy = [{ field: { fieldPath: this.order.field }, direction: this.order.direction }];
    if (this.max) structuredQuery.limit = this.max;

    const response = await request(':runQuery', {
      method: 'POST',
      body: JSON.stringify({ structuredQuery }),
    });
    const rows = await response.json() as { document?: { name: string; fields?: Record<string, FirestoreValue> } }[];
    const docs = rows.filter(row => row.document).map(row => {
      const doc = row.document!;
      return {
        id: doc.name.split('/').pop()!,
        data: <T = any>(): T => decodeDocument(doc.fields || {}) as T,
      };
    });
    return { docs, empty: docs.length === 0 };
  }

  doc(id: string) { return new RestDocument(this.collection, id); }

  async listDocuments(): Promise<RestDocument[]> {
    const docs: RestDocument[] = [];
    let pageToken = '';
    do {
      const query = new URLSearchParams({ pageSize: '300' });
      if (pageToken) query.set('pageToken', pageToken);
      const response = await request(`/${this.collection}?${query}`);
      const data = await response.json() as { documents?: { name: string }[]; nextPageToken?: string };
      for (const document of data.documents || []) docs.push(new RestDocument(this.collection, document.name.split('/').pop()!));
      pageToken = data.nextPageToken || '';
    } while (pageToken);
    return docs;
  }
}

export const FieldValue = {
  increment(value: number) {
    return { __fieldTransform: 'increment', value };
  },
  arrayUnion(...elements: unknown[]) {
    return { __fieldTransform: 'arrayUnion', elements };
  },
};

export const db = {
  collection(name: string) {
    return new RestQuery(name);
  },
};

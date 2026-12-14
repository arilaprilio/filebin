# FileBin

An account-free temporary file sharing web app inspired by [filebin.net](https://filebin.net). Built with Next.js 16, Storj S3 object storage, and Firebase Firestore for metadata.

## Overview

Uploaded files are grouped into a bin with an auto-generated or custom URL. No sign-up is required: owner actions (adding or deleting files and deleting the bin) are authorized via a bin key (`X-Owner-Key`), while anyone with the link can download files individually or package them into a single ZIP archive in the browser.

Built-in limits and behavior:

- Direct browser-to-Storj transfers via presigned URLs (up to 500 MB per file, 100 files per bin)
- Automatic 7-day expiry through lazy cleanup on access and scheduled cron jobs
- In-memory per-IP rate limits for creating bins (5 bins/minute) and requesting upload URLs (30 files/minute)
- Automatic upload lock (chain overlay and HTTP `507`) when remaining storage drops to 100 MB or less
- Light and dark neobrutalism themes with a custom 404 page, Indonesian/English UI toggle, and design direction documented in `DESIGN.md`
- Hidden admin panel (default `/admin`, configurable via `ADMIN_PATH`) with login rate limiting, bin management, Storj bucket profile rotation, per-profile connection tests, and bucket-to-bucket migration

## Architecture

- Frontend and API: Next.js 16 (App Router and Proxy), Tailwind CSS v4, Framer Motion
- Metadata: Firebase Firestore accessed over REST using Web Crypto JWT signing, so the same codebase runs on both Node.js (Vercel) and Cloudflare Workers
- File storage: Storj S3-compatible buckets, with file bytes flowing directly between the browser and Storj via presigned URLs

## Local Setup

### Prerequisites

- Node.js 18+ ([nodejs.org](https://nodejs.org/))
- Google account for Firebase Firestore
- Storj account for S3-compatible file storage

### 1. Clone and install dependencies

```bash
git clone https://github.com/arilaprilio/filebin.git
cd filebin
npm install
```

### 2. Set up Firebase Firestore

Firestore stores bin metadata, file records, encrypted Storj profiles, and admin login rate-limit counters.

1. Open [console.firebase.google.com](https://console.firebase.google.com/) and create a project (Google Analytics is not needed).
2. In the left sidebar, go to Build > Firestore Database and click Create database.
3. Choose a nearby region (for example `asia-southeast1` for Singapore or `asia-southeast2` for Jakarta), select Start in production mode, and create the database. Without an active database, uploads fail with `PERMISSION_DENIED`.
4. If `PERMISSION_DENIED` still appears, enable the Cloud Firestore API for the same project in [Google Cloud Console](https://console.cloud.google.com/apis/library).
5. Open Project settings > Service accounts > Generate new private key to download the JSON credentials file. Keep this file private.

### 3. Set up Storj

1. Sign up at [storj.io](https://www.storj.io/) and open the Storj Console for your region.
2. Go to Buckets and create a bucket (for example `filebin`).
3. Go to Access > Create S3 Credentials (or Create Access Grant > S3), grant All permissions (Read, Write, List, Delete) for that bucket, and save the Access Key, Secret Key, and Endpoint (`https://gateway.storjshare.io`). The secret key is shown only once.
4. Enable CORS on the bucket for `GET` and `PUT` from your app origin so direct browser uploads work (a sample policy is included on `/api-docs`).

### 4. Configure environment variables

Copy the template:

```bash
cp .env.example .env
```

Fill in `.env` (or `.env.local`):

```env
# Storj (S3-compatible)
STORJ_ENDPOINT=https://gateway.storjshare.io
STORJ_REGION=us-east-1
STORJ_BUCKET=filebin
STORJ_ACCESS_KEY=your-access-key
STORJ_SECRET_KEY=your-secret-key

# Firebase Firestore (paste the entire service account JSON on a single line)
FIREBASE_SERVICE_ACCOUNT={"type":"service_account","project_id":"filebin-xxxxx","private_key_id":"...","private_key":"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n","client_email":"firebase-adminsdk-xxxxx@filebin-xxxxx.iam.gserviceaccount.com","client_id":"...","auth_uri":"https://accounts.google.com/o/oauth2/auth","token_uri":"https://oauth2.googleapis.com/token","auth_provider_x509_cert_url":"https://www.googleapis.com/oauth2/v1/certs","client_x509_cert_url":"..."}

# Admin (required; if empty, admin login is rejected fail-closed)
ADMIN_PASSWORD=replace-with-a-strong-password
ADMIN_SETTINGS_SECRET=replace-with-a-random-string-at-least-32-chars

# Optional: custom admin path and API prefix (default: admin)
# ADMIN_PATH=manage-7x9k

# Optional: failed admin login limit per IP (default: 5 attempts per 15 minutes)
# ADMIN_LOGIN_MAX_ATTEMPTS=5
# ADMIN_LOGIN_WINDOW_MINUTES=15

# Optional: public per-IP in-memory rate limits (default: 5 bins/min and 30 files/min)
# BIN_CREATE_RATE_LIMIT=5
# BIN_CREATE_WINDOW_SECONDS=60
# FILE_UPLOAD_RATE_LIMIT=30
# FILE_UPLOAD_WINDOW_SECONDS=60

# Optional: storage quota and auto-lock threshold (default: 25 GB limit, lock at <= 100 MB left)
# STORAGE_LIMIT_GB=25
# STORAGE_LOW_THRESHOLD_MB=100

# Cron cleanup secret
CRON_SECRET=replace-with-a-random-cron-secret
```

Keep `FIREBASE_SERVICE_ACCOUNT` on a single line with no unescaped line breaks.

### 5. Run the app

```bash
# Development
npm run dev

# Production
npm run build
npm start
```

Open `http://localhost:3000`.

## Troubleshooting

### `PERMISSION_DENIED: Cloud Firestore API has not been used`

The Cloud Firestore API is not enabled in Google Cloud. Follow the link in the error message, click Enable, wait 1 to 2 minutes, and restart `npm run dev`.

### `Failed to create bin` or `Failed to upload file`

Check that all required `.env` values are set, the Firestore database exists (not only the Firebase project), and your Storj bucket and credentials are valid. Restart the dev server after editing `.env`.

### `Service account object must contain a string "project_id"`

`FIREBASE_SERVICE_ACCOUNT` is empty or malformed. Re-download the service account JSON from Firebase Console and paste the complete JSON on one line with no leading or trailing spaces.

### Upload succeeds but downloads fail

Your Storj S3 credentials lack sufficient permissions or bucket CORS is missing. Recreate the S3 credentials with All permissions for the bucket and ensure CORS allows `GET` and `PUT`.

## Deployment

### Vercel

`vercel.json` is configured for the Node.js runtime.

1. Import the repository into Vercel using the Next.js framework preset and build command `npm run build`.
2. Add the environment variables from `.env.example`, including `FIREBASE_SERVICE_ACCOUNT`, Storj credentials, `ADMIN_PASSWORD`, `ADMIN_SETTINGS_SECRET`, and `CRON_SECRET`.
3. Keep API routes on the Node.js runtime (not Edge).
4. Add your Vercel domain to your Storj bucket CORS rules for `GET` and `PUT`.
5. `vercel.json` schedules `/api/cron` daily (`0 0 * * *`, compatible with the Vercel Hobby plan). Vercel automatically sends `Authorization: Bearer <CRON_SECRET>` to clean up expired bins and stale `rate_limits` documents.

Nothing is stored on the Vercel filesystem; metadata lives in Firestore and uploaded files live in Storj.

### Cloudflare Workers

This repository includes OpenNext (`open-next.config.ts`), `wrangler.jsonc` with `nodejs_compat`, and `custom-worker.mjs`.

```bash
# Authenticate with Cloudflare
npx wrangler login

# Build Next.js and bundle for Workers
npm run cf:build

# Upload secrets from .env
npm run cf:secrets

# Deploy to Workers
npm run cf:deploy
```

Local preview:

```bash
npm run cf:build
npm run cf:dev -- --port 8787
```

Workers deployment notes:

- `cacheComponents` and `partialPrefetching` stay disabled so static pages remain compatible with Workers.
- On Windows, `cf:build` runs a helper script so OpenNext uses directory junctions instead of symlinks. For more reliable local preview on Windows, use WSL.
- Use `.dev.vars.example` as the local Wrangler reference. Do not commit `.env` or `.dev.vars`.
- Add your `*.workers.dev` or custom domain to Storj bucket CORS rules for `GET` and `PUT`.
- Keep `ADMIN_SETTINGS_SECRET` identical across environments so encrypted Storj profiles remain decryptable.
- The Cron Trigger in `wrangler.jsonc` runs hourly (`0 * * * *`) via `custom-worker.mjs`, calling `/api/cron` internally with `CRON_SECRET`. Hourly execution fits within the Cloudflare Workers free tier.

## Project Structure

```text
DESIGN.md                     # Neobrutalism design direction, palette, and dials
custom-worker.mjs             # Cloudflare Workers entrypoint and hourly scheduled cron
src/
├── proxy.ts                  # Runtime ADMIN_PATH rewrite and /admin + /api/admin hiding
├── app/
│   ├── page.tsx              # Home page (upload form)
│   ├── layout.tsx            # Root layout, theme init script, providers
│   ├── not-found.tsx         # Custom 404 page
│   ├── globals.css           # Tailwind v4 and light/dark theme tokens
│   ├── admin/page.tsx        # Hidden admin dashboard (path configurable via ADMIN_PATH)
│   ├── b/[id]/               # Bin page and file download route
│   ├── about/                # About page
│   ├── api-docs/             # Interactive API documentation
│   ├── terms/                # Terms and conditions
│   └── api/
│       ├── bins/             # POST create bin (rate-limited), GET list (admin session)
│       ├── bins/[id]/        # GET bin details, DELETE bin
│       ├── bins/[id]/files/  # POST presigned upload URL (rate-limited + storage guard)
│       ├── bins/[id]/files/[fileId]/  # GET download redirect, DELETE file
│       ├── bins/[id]/zip/    # GET presigned URLs for browser ZIP packaging
│       ├── storage/status/   # GET aggregate storage quota and upload lock status
│       ├── cron/             # GET cleanup for expired bins and rate_limits
│       └── admin/            # Stats, cleanup, session, storage profiles, migration
├── components/
│   ├── layout/               # Navbar (theme + language toggle), Footer
│   ├── admin/                # StorageSettings, StorageMigration
│   ├── api/                  # API documentation components
│   ├── StorageLockedOverlay.tsx # Chain-lock overlay when remaining storage <= threshold
│   ├── NotFoundContent.tsx   # Custom 404 UI
│   ├── UploadZone.tsx        # Drag-and-drop upload form
│   ├── HeroSection.tsx       # Home page heading
│   └── FeaturesSection.tsx   # Capability overview
├── lib/
│   ├── adminPath.ts          # ADMIN_PATH normalization and client API base helper
│   ├── auth.ts               # Constant-time Basic auth, owner key, and bin ID validation
│   ├── rateLimit.ts          # Admin login (memory + Firestore) and public upload rate limits
│   ├── storageStatus.ts      # Storage quota calculation with 30-second cache
│   ├── session.ts            # Signed HttpOnly admin session cookie
│   ├── theme.tsx             # Light/dark theme provider
│   ├── storj.ts              # Storj S3 client
│   ├── firebase.ts           # Firestore REST client
│   └── utils.ts              # Size formatting, ID generation, and filename sanitization
└── types/
    └── index.ts              # TypeScript interfaces
```

## API Endpoints

Interactive documentation with copy-ready `curl` examples (in Indonesian and English) is available at `/api-docs`.

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/bins` | Create a bin (rate-limited, returns `507` when storage is full) |
| `GET` | `/api/bins?status=active` | List bins (requires admin session cookie, `ownerKey` omitted) |
| `GET` | `/api/bins/:id` | Get bin details (`ownerKey` omitted) |
| `DELETE` | `/api/bins/:id` | Delete a bin and all its files (`X-Owner-Key` or admin session) |
| `POST` | `/api/bins/:id/files` | Request a presigned upload URL (rate-limited, returns `507` when storage is full) |
| `GET` | `/api/bins/:id/files/:fileId` | Download a file (redirects to a presigned URL) |
| `DELETE` | `/api/bins/:id/files/:fileId` | Delete a single file (`X-Owner-Key` or admin session) |
| `GET` | `/api/bins/:id/zip` | Get presigned URLs for client-side ZIP packaging |
| `GET` | `/api/storage/status` | Aggregate storage quota, remaining bytes, and upload lock status |
| `GET` | `/api/cron` | Clean up expired bins and stale `rate_limits` (`Bearer CRON_SECRET`) |
| `GET` | `/api/admin` | Admin stats and bin list (or `/<ADMIN_PATH>/api` when `ADMIN_PATH` is set) |
| `POST` | `/api/admin` | Clean up expired bins (or `/<ADMIN_PATH>/api` when `ADMIN_PATH` is set) |

## Admin Panel

The admin panel lives at `/admin` by default with no navbar link, and can be moved at runtime with `ADMIN_PATH`.

- When `ADMIN_PATH` is set (for example `ADMIN_PATH=manage-7x9k`), direct requests to `/admin` and `/api/admin/*` return `404`. The UI and admin API are served at `/manage-7x9k` and `/manage-7x9k/api/*` without bundling `ADMIN_PATH` into client JavaScript.
- Failed login attempts are rate-limited per IP (default 5 attempts per 15 minutes, returning `429` with `Retry-After`) using an in-memory cache backed by Firestore (`rate_limits`).
- Authentication checks `ADMIN_PASSWORD` in constant time (`timingSafeEqual`) and fails closed (`503`) if `ADMIN_PASSWORD` is unset. Sessions use a 7-day signed HttpOnly cookie.
- Storj Storage management supports multiple bucket/key profiles, direct connection tests on every saved profile (including the `.env` legacy profile) and in the add/edit form, and switching the active profile without a restart.
- Storj credentials are encrypted in Firestore with AES-256-GCM using `ADMIN_SETTINGS_SECRET` and are never returned to the browser. Each uploaded file stores its `storageId`, so older files remain downloadable after bucket rotation.

### Rotating Storj buckets

1. Create a new bucket and S3 credentials in the Storj Console.
2. Open the admin panel, go to Storj Storage, and add a new profile.
3. Enter the endpoint, region, bucket name, access key, and secret key.
4. Click Tes Koneksi to verify read/write/delete permissions, then save and activate the profile.
5. New uploads go to the active profile while existing files stay pinned to their original profile. Delete old profiles only after all bins referencing them have expired or been migrated.

### Migrating files between buckets

Switching the active profile does not move existing objects. Use the bucket migration tool in the admin panel to copy them:

1. Save the destination profile and verify its connection test succeeds.
2. Select the source and destination profiles, then start migration and activation.
3. The admin browser downloads each object from a source presigned URL and uploads it to a destination presigned URL while the server verifies byte length with `HeadObject` before updating `storageId`.
4. Failed items can be retried on a subsequent run; already migrated files are skipped. Source objects are not deleted automatically.

Both buckets must allow `GET` and `PUT` CORS requests from your app origin. Changing `ADMIN_SETTINGS_SECRET` makes previously encrypted profiles unreadable.

## License

MIT

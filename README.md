# FileBin: Drop. Share. Done.

A neobrutalism-themed temporary file sharing web app inspired by [filebin.net](https://filebin.net). Built with **Next.js**, powered by **Storj** decentralized storage and **Firebase Firestore** database.

![Neobrutalism Design](https://img.shields.io/badge/Design-Neobrutalism-FFD23F?style=flat-square&labelColor=111111)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=next.js)
![Storj](https://img.shields.io/badge/Storage-Storj-2683FF?style=flat-square)
![Firebase](https://img.shields.io/badge/Database-Firebase-FFCA28?style=flat-square&logo=firebase)

## Features

- **Drag & Drop Upload**: Multi-file upload directly to Storj via presigned URLs with real-time progress bars
- **Bin System**: Files grouped in bins with auto-generated or custom URLs (up to 100 files per bin, 500MB per file)
- **Auto-Expire**: Bins automatically expire and are cleaned up after 7 days
- **ZIP Download**: Package and download all files in a bin as a single ZIP archive in the browser
- **Admin Dashboard**: Hidden panel (default `/admin`, customizable via `ADMIN_PATH`) with login rate limiting, bin management, and Storj bucket rotation/migration
- **No Sign-up Required**: Upload and share without creating an account; owner permissions use a bin key
- **Decentralized Storage**: Files stored on Storj's distributed S3-compatible network
- **Neobrutalism UI & Dark Mode**: Warm paper light mode and charcoal dark mode with WCAG AA contrast, custom 404 page, and full keyboard accessibility (documented in `DESIGN.md`)
- **Storage Guard & Rate Limiting**: Per-IP rate limits for bin creation (`5/min`) and file uploads (`30/min`), plus automatic upload lock (chain overlay + HTTP `507`) when remaining storage drops to `<= 100MB`

## Architecture

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Next.js    │────>│   Firebase   │     │    Storj     │
│  (Frontend   │     │  Firestore   │     │  S3 Bucket   │
│  + API)      │     │  (Metadata)  │     │  (Files)     │
└──────────────┘     └──────────────┘     └──────────────┘
```

- **Frontend**: Next.js 16, Tailwind CSS v4, Framer Motion
- **Database**: Firebase Firestore — bin metadata, file records
- **Storage**: Storj S3-compatible bucket — actual file binary storage
- **API Routes**: Next.js API routes handle upload/download/delete

---

## Setup Guide

### Prerequisites

- **Node.js 18+** — [Download](https://nodejs.org/)
- **Google Account** — for Firebase
- **Storj Account** — for file storage

### Step 1 — Clone & Install

```bash
git clone <repo-url>
cd filebin
npm install
```

### Step 2 — Setup Firebase (Database)

Firebase Firestore digunakan untuk menyimpan metadata bins dan files.

#### 2.1 Buat Firebase Project

1. Buka [console.firebase.google.com](https://console.firebase.google.com/)
2. Klik **"Add project"** / **"Tambahkan project"**
3. Masukkan nama project (contoh: `filebin`)
4. Google Analytics boleh dimatikan (tidak diperlukan)
5. Klik **"Create project"**

#### 2.2 Aktifkan Firestore Database

> **Ini langkah yang paling sering terlewat!** Tanpa ini, upload akan error `PERMISSION_DENIED`.

1. Di Firebase Console, buka **Build** → **Firestore Database** (sidebar kiri)
2. Klik **"Create database"**
3. Pilih lokasi server:
   - `asia-southeast1` (Singapore) — untuk Indonesia
   - `asia-southeast2` (Jakarta) — jika tersedia
   - Atau lokasi terdekat lainnya
4. Pilih **"Start in production mode"**
5. Klik **"Create"** / **"Enable"**
6. Tunggu sampai database siap (1-2 menit)

#### 2.3 Aktifkan Firestore API di Google Cloud

> Jika tetap error `PERMISSION_DENIED`, kemungkinan API belum aktif.

1. Buka [Google Cloud Console → APIs](https://console.cloud.google.com/apis/library)
2. Pastikan project yang benar dipilih di dropdown atas
3. Cari **"Cloud Firestore API"**
4. Klik → **"Enable"**
5. Tunggu 1-2 menit

Atau buka langsung:
```
https://console.developers.google.com/apis/api/firestore.googleapis.com/overview?project=YOUR_PROJECT_ID
```
Ganti `YOUR_PROJECT_ID` dengan ID project kamu.

#### 2.4 Download Service Account Key

1. Di Firebase Console → klik ikon **gear** (Settings) → **Project settings**
2. Buka tab **"Service accounts"**
3. Klik **"Generate new private key"**
4. File JSON akan terdownload — **JANGAN share file ini ke siapapun!**
5. Buka file JSON tersebut, copy **SELURUH isinya**

### Step 3 — Setup Storj (File Storage)

Storj digunakan untuk menyimpan file yang diupload (S3-compatible).

#### 3.1 Buat Akun Storj

1. Buka [storj.io](https://www.storj.io/) → **"Start for Free"**
2. Daftar dengan email
3. Verifikasi email

#### 3.2 Buat Bucket

1. Login ke [Storj Console](https://eu1.storj.io/) (atau us1/ap1 sesuai region)
2. Buka **"Buckets"** di sidebar
3. Klik **"New Bucket"**
4. Nama bucket: `filebin` (atau nama lain)
5. Klik **"Create Bucket"**

#### 3.3 Generate S3 Credentials

1. Buka **"Access"** di sidebar
2. Klik **"Create S3 Credentials"** atau **"Create Access Grant"** → S3
3. Beri nama (contoh: `filebin-access`)
4. Pilih permissions: **All** (Read, Write, List, Delete)
5. Pilih bucket: `filebin` (bucket yang baru dibuat)
6. Klik **"Create"**
7. Catat:
   - **Access Key** — seperti `jx7a...`
   - **Secret Key** — seperti `j3mE...`
   - **Endpoint** — `https://gateway.storjshare.io`

> **Simpan credentials ini!** Secret key hanya ditampilkan sekali.

### Step 4 — Configure Environment

```bash
cp .env.example .env
```

Edit file `.env` (atau `.env.local`):

```env
# ============================
# Storj (S3-Compatible Storage)
# ============================
STORJ_ENDPOINT=https://gateway.storjshare.io
STORJ_REGION=us-east-1
STORJ_BUCKET=filebin
STORJ_ACCESS_KEY=paste-access-key-disini
STORJ_SECRET_KEY=paste-secret-key-disini

# ============================
# Firebase (Firestore Database)
# ============================
# Paste SELURUH isi file JSON service account di satu baris:
FIREBASE_SERVICE_ACCOUNT={"type":"service_account","project_id":"filebin-xxxxx","private_key_id":"...","private_key":"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n","client_email":"firebase-adminsdk-xxxxx@filebin-xxxxx.iam.gserviceaccount.com","client_id":"...","auth_uri":"https://accounts.google.com/o/oauth2/auth","token_uri":"https://oauth2.googleapis.com/token","auth_provider_x509_cert_url":"https://www.googleapis.com/oauth2/v1/certs","client_x509_cert_url":"..."}

# ============================
# Admin
# ============================
ADMIN_PASSWORD=ganti-dengan-password-kuat
ADMIN_SETTINGS_SECRET=ganti-dengan-string-acak-minimal-32-karakter

# Opsional: ubah path panel admin & API-nya agar /admin dan /api/admin/* mengembalikan 404
# ADMIN_PATH=kelola-7x9k

# Opsional: batas percobaan login gagal per IP (default: 5 kali per 15 menit)
# ADMIN_LOGIN_MAX_ATTEMPTS=5
# ADMIN_LOGIN_WINDOW_MINUTES=15

# Opsional: rate limit publik per IP di memory (default: 5 bin/menit & 30 file/menit)
# BIN_CREATE_RATE_LIMIT=5
# BIN_CREATE_WINDOW_SECONDS=60
# FILE_UPLOAD_RATE_LIMIT=30
# FILE_UPLOAD_WINDOW_SECONDS=60

# Opsional: kuota storage & ambang tutup otomatis form upload (default: 25GB, tutup saat sisa <= 100MB)
# STORAGE_LIMIT_GB=25
# STORAGE_LOW_THRESHOLD_MB=100

# ============================
# Cron (Auto-cleanup expired bins)
# ============================
CRON_SECRET=random-secret-string-disini
```

> **Tips:** Untuk `FIREBASE_SERVICE_ACCOUNT`, buka file JSON → select all → copy → paste dalam satu baris. Pastikan tidak ada line break.

### Step 5 — Run

```bash
# Development
npm run dev

# Production
npm run build
npm start
```

Buka [http://localhost:3000](http://localhost:3000)

---

## Troubleshooting

### Error: `PERMISSION_DENIED: Cloud Firestore API has not been used`

**Penyebab:** Firestore API belum diaktifkan di Google Cloud.

**Solusi:**
1. Buka link yang ada di error message
2. Klik **"Enable"**
3. Tunggu 1-2 menit
4. Restart dev server (`Ctrl+C` → `npm run dev`)

### Error: `Failed to create bin` / `Failed to upload file`

**Penyebab:** Firebase atau Storj belum di-setup dengan benar.

**Cek:**
1. Pastikan `.env` sudah terisi semua
2. Pastikan Firestore Database sudah dibuat (bukan cuma project)
3. Pastikan Storj bucket sudah ada dan credentials benar
4. Restart dev server setelah mengubah `.env`

### Error: `Service account object must contain a string "project_id"`

**Penyebab:** `FIREBASE_SERVICE_ACCOUNT` kosong atau format salah.

**Solusi:**
1. Download ulang service account JSON dari Firebase Console
2. Copy **seluruh** isi JSON dalam satu baris
3. Pastikan tidak ada spasi di awal/akhir

### Upload sukses tapi file tidak bisa didownload

**Penyebab:** Storj credentials tidak punya permission yang cukup.

**Solusi:** Buat ulang S3 credentials di Storj Console dengan permission **All** untuk bucket yang digunakan.

---

## Deployment

### Vercel

`vercel.json` sudah disertakan dan aplikasi menggunakan Node.js runtime.

1. Import repository ke Vercel.
2. Framework **Next.js**, build command `npm run build`.
3. Isi seluruh environment variables dari `.env.example`, terutama `FIREBASE_SERVICE_ACCOUNT`, kredensial Storj, `ADMIN_PASSWORD`, `ADMIN_SETTINGS_SECRET`, dan `CRON_SECRET`.
4. Jangan gunakan Edge runtime untuk API routes.
5. Tambahkan domain Vercel ke CORS bucket Storj untuk `GET` dan `PUT`.
6. **Auto-Cron (`0 0 * * *`)**: `vercel.json` menjadwalkan `/api/cron` sekali sehari (kompatibel dengan Vercel Hobby gratis; Vercel otomatis mengirim header `Authorization: Bearer <CRON_SECRET>`). Cron membersihkan bin kedaluwarsa beserta dokumen `rate_limits` yang sudah lewat masa berlakunya.

Tidak ada file yang disimpan di filesystem Vercel. Metadata dan profil Storj tetap berada di Firestore, sedangkan file berada di bucket Storj.

### Cloudflare Workers

Aplikasi menyertakan OpenNext (`open-next.config.ts`) dan `wrangler.jsonc` dengan `nodejs_compat`. Akses Firestore menggunakan **REST API + service account JWT via Web Crypto**, bukan `firebase-admin`, sehingga kode yang sama berjalan di Vercel dan Workers.

```bash
# Login ke akun Cloudflare
npx wrangler login

# Build Next.js + bundle Workers
npm run cf:build

# Upload secrets dari .env (jangan commit file ini)
npm run cf:secrets

# Deploy ke Workers
npm run cf:deploy
```

Preview lokal:

```bash
npm run cf:build
npm run cf:dev -- --port 8787
```

Catatan deployment:

- `cacheComponents` dan `partialPrefetching` sengaja tidak diaktifkan agar halaman statis kompatibel dengan Workers.
- Di Windows, `cf:build` menjalankan patch kecil agar OpenNext memakai directory junction alih-alih symlink yang membutuhkan administrator. Untuk preview Windows yang lebih stabil, gunakan WSL.
- `.dev.vars.example` tersedia sebagai referensi environment untuk Wrangler. Jangan commit `.env` atau `.dev.vars`.
- Tambahkan domain `*.workers.dev` aplikasi ke CORS bucket Storj untuk `GET` dan `PUT`.
- Migrasi bucket tetap berjalan melalui browser admin sehingga file besar tidak melewati memori Workers.
- `ADMIN_SETTINGS_SECRET` harus sama di semua environment agar profil Storj terenkripsi tetap dapat didekripsi.
- **Auto-Cron (`0 * * * *`)**: `wrangler.jsonc` menjalankan Cron Trigger Cloudflare Workers setiap jam melalui `custom-worker.mjs` yang memanggil `/api/cron` secara internal memakai `CRON_SECRET` untuk membersihkan bin kedaluwarsa dan dokumen `rate_limits` yang sudah lewat masa berlakunya (termasuk dalam paket gratis Cloudflare Workers). Pastikan `CRON_SECRET` sudah diset via `npm run cf:secrets`.

## Project Structure

```
DESIGN.md                     # Neobrutalism design direction, palette, and dials
custom-worker.mjs             # Cloudflare Workers entrypoint + hourly scheduled cron
src/
├── proxy.ts                  # Runtime ADMIN_PATH rewrite & /admin + /api/admin hiding
├── app/
│   ├── page.tsx              # Homepage (upload UI)
│   ├── layout.tsx            # Root layout, theme init script, providers
│   ├── not-found.tsx         # Custom themed 404 page
│   ├── globals.css           # Tailwind v4 + neobrutalism light/dark tokens
│   ├── admin/page.tsx        # Admin dashboard (hidden, customizable via ADMIN_PATH)
│   ├── b/[id]/               # Bin view page & file download route
│   ├── about/                # About page
│   ├── api-docs/             # Interactive API documentation
│   ├── terms/                # Terms & conditions
│   └── api/
│       ├── bins/             # POST create (rate-limited), GET list (admin session)
│       ├── bins/[id]/        # GET detail, DELETE bin
│       ├── bins/[id]/files/  # POST presigned upload URL (rate-limited + storage guard)
│       ├── bins/[id]/files/[fileId]/  # GET download, DELETE file
│       ├── bins/[id]/zip/    # GET presigned URLs for client ZIP
│       ├── storage/status/   # GET aggregate storage quota & lock state
│       ├── cron/             # GET cleanup expired bins & rate_limits
│       └── admin/            # stats, cleanup, session, storage profiles, migration
├── components/
│   ├── layout/               # Navbar (theme + language switch), Footer
│   ├── admin/                # StorageSettings (with per-profile connection test), StorageMigration
│   ├── api/                  # API docs components
│   ├── StorageLockedOverlay.tsx # Chain-lock overlay when remaining storage <= threshold
│   ├── NotFoundContent.tsx   # Custom 404 UI
│   ├── UploadZone.tsx        # Drag & drop upload
│   ├── HeroSection.tsx       # Landing hero
│   └── FeaturesSection.tsx   # Feature overview
├── lib/
│   ├── adminPath.ts          # ADMIN_PATH normalization & client API base helper
│   ├── auth.ts               # Constant-time Basic auth, owner key & bin ID validation
│   ├── rateLimit.ts          # Admin login (memory + Firestore) & public upload (memory) rate limits
│   ├── storageStatus.ts      # Storage quota calculation & 30s cache
│   ├── session.ts            # Signed HttpOnly admin session cookie
│   ├── theme.tsx             # Light/dark theme provider
│   ├── storj.ts              # S3 client (Storj)
│   ├── firebase.ts           # Firestore REST client
│   └── utils.ts              # Helpers, ID gen, file icons
└── types/
    └── index.ts              # TypeScript interfaces
```

## API Endpoints

Interactive documentation is available at **`/api-docs`** (bilingual ID/EN, with copy-paste ready curl examples).

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/bins` | Create a new bin (rate-limited, returns `507` if storage full) |
| `GET` | `/api/bins?status=active` | List bins (admin session cookie required, `ownerKey` hidden) |
| `GET` | `/api/bins/:id` | Get bin details (`ownerKey` hidden) |
| `DELETE` | `/api/bins/:id` | Delete bin + all files (`X-Owner-Key` or admin session) |
| `POST` | `/api/bins/:id/files` | Request presigned upload URL (rate-limited, returns `507` if storage full) |
| `GET` | `/api/bins/:id/files/:fileId` | Download file (redirect to presigned URL) |
| `DELETE` | `/api/bins/:id/files/:fileId` | Delete file (`X-Owner-Key` or admin session) |
| `GET` | `/api/bins/:id/zip` | Get presigned URLs for client-side ZIP download |
| `GET` | `/api/storage/status` | Aggregate storage quota, remaining bytes, and upload lock status |
| `GET` | `/api/cron` | Cleanup expired bins & `rate_limits` (`Bearer CRON_SECRET`) |
| `GET` | `/api/admin` | Admin stats & bin list (or `/<ADMIN_PATH>/api` when `ADMIN_PATH` is set) |
| `POST` | `/api/admin` | Cleanup expired bins (or `/<ADMIN_PATH>/api` when `ADMIN_PATH` is set) |

## Admin Panel

Admin panel tersembunyi di `/admin` secara default (tidak ada link di navbar), dan path-nya bisa diganti via environment variable `ADMIN_PATH`.

- **Custom Admin Path (`ADMIN_PATH`)**: jika diisi (misal `ADMIN_PATH=kelola-7x9k`), akses langsung ke `/admin` dan `/api/admin/*` otomatis dibalas `404`, sedangkan panel dan API-nya diakses lewat `/kelola-7x9k` dan `/kelola-7x9k/api/*` secara runtime tanpa rebuild. Nilai `ADMIN_PATH` tidak pernah dibundel ke JS klien.
- **Rate Limit Anti-Bruteforce**: percobaan login gagal dibatasi per IP (default 5 kali per 15 menit -> `429 Too Many Requests` dengan header `Retry-After`), dapat diatur lewat `ADMIN_LOGIN_MAX_ATTEMPTS` dan `ADMIN_LOGIN_WINDOW_MINUTES`. Counter disimpan di memory + Firestore (`rate_limits`) agar konsisten di Cloudflare Workers.
- **Fail-Closed Auth**: login menggunakan password dari `ADMIN_PASSWORD` dengan perbandingan constant-time (`timingSafeEqual`). Jika `ADMIN_PASSWORD` kosong, semua login admin ditolak (`503`).
- Session disimpan sebagai cookie HTTP-only bertanda tangan selama 7 hari
- Dashboard: total bins, files, storage used
- **Storj Storage:** buat beberapa profil bucket/key, tombol **Tes Koneksi** langsung pada setiap profil (termasuk profil `.env` / `legacy`) maupun di form tambah/edit untuk verifikasi baca/tulis/hapus, dan aktifkan profil baru tanpa restart
- **Migrasi Bucket:** salin semua file dari profil lama ke profil baru melalui browser admin, dengan progress, resume, verifikasi ukuran, dan update metadata per file
- Kredensial Storj dienkripsi AES-256-GCM di Firestore menggunakan `ADMIN_SETTINGS_SECRET`; access/secret key tidak pernah dikembalikan ke browser
- Setiap file menyimpan `storageId` profil saat upload, jadi bin lama tetap memakai profil aslinya setelah rotasi. Jangan hapus profil yang masih dipakai file aktif
- Delete individual bins
- Bulk cleanup expired bins
- View semua bins + expiry status

### Rotasi Storj setiap 30 hari

1. Buat bucket dan S3 credentials baru di Storj Console.
2. Buka `/admin` → **Storj Storage** → **Profil Baru**.
3. Isi endpoint, region, bucket, access key, dan secret key baru.
4. Klik **Tes Koneksi**, lalu **Simpan & Aktifkan**.
5. Upload berikutnya memakai profil baru. File lama tetap menggunakan profil saat file tersebut diupload.
6. Hapus profil lama hanya setelah semua bin yang memakainya kedaluwarsa/dihapus dan akun Storj lama tidak lagi diperlukan.

### Migrasi isi bucket lama ke bucket baru

Mengganti profil aktif saja tidak memindahkan objek yang sudah ada. Gunakan **Migrasi Bucket** di `/admin` untuk menyalinnya:

1. Buat profil tujuan dan pastikan **Tes Koneksi** berhasil.
2. Di bagian **Migrasi Bucket**, pilih profil sumber dan tujuan.
3. Klik **Mulai Migrasi & Aktifkan**. Upload baru langsung masuk ke bucket tujuan, sedangkan file lama disalin satu per satu.
4. Admin browser mengunduh dari URL presigned sumber dan mengupload ke URL presigned tujuan. Server hanya mengelola metadata dan verifikasi `HeadObject`, sehingga file besar tidak membebani memori server.
5. Metadata `storageId` hanya diubah setelah objek tujuan terverifikasi memiliki ukuran yang sama.
6. Jika ada item gagal, migrasi dapat dijalankan ulang; item yang sudah bermigrasi dilewati. Objek sumber **tidak dihapus otomatis**.

Pastikan CORS pada kedua bucket mengizinkan `GET` dan `PUT` dari domain aplikasi.

> Jika `ADMIN_SETTINGS_SECRET` diganti, profil terenkripsi sebelumnya tidak dapat didekripsi. Simpan secret ini dengan aman. Jika tidak diisi, sistem memakai `ADMIN_PASSWORD` sebagai fallback.

## License

MIT

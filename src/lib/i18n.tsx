'use client';

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';

export type Lang = 'id' | 'en';

const translations = {
  'nav.skip': { id: 'Langsung ke konten utama', en: 'Skip to main content' },
  'nav.github': { id: 'Buka repositori FileBin di GitHub', en: 'Open FileBin repository on GitHub' },
  'nav.lang_group': { id: 'Pilihan bahasa', en: 'Language selection' },
  'nav.theme_to_dark': { id: 'Aktifkan mode gelap', en: 'Switch to dark mode' },
  'nav.theme_to_light': { id: 'Aktifkan mode terang', en: 'Switch to light mode' },

  'hero.title1': { id: 'Taruh. Bagikan.', en: 'Drop. Share.' },
  'hero.title2': { id: 'Selesai.', en: 'Done.' },
  'hero.subtitle': {
    id: 'Upload file hingga 500MB per file, dapatkan link untuk dibagikan, dan file otomatis terhapus dalam 7 hari. Tanpa akun, tanpa iklan.',
    en: 'Upload files up to 500MB each, get a shareable link, and files auto-expire in 7 days. No account, no ads.',
  },
  'hero.powered': { id: 'penyimpanan terdesentralisasi Storj', en: 'Storj decentralized storage' },
  'hero.badge1': { id: 'Maks 500MB', en: 'Up to 500MB' },
  'hero.badge2': { id: 'Terenkripsi', en: 'Encrypted' },
  'hero.badge3': { id: 'Langsung ke Storage', en: 'Direct to Storage' },

  'upload.custom_name': { id: 'Nama bin kustom', en: 'Custom bin name' },
  'upload.optional': { id: 'opsional', en: 'optional' },
  'upload.placeholder': { id: 'contoh: fileku2024', en: 'e.g. myfiles2024' },
  'upload.auto_hint': { id: 'Kosongkan untuk nama otomatis', en: 'Leave empty for auto-generated name' },
  'upload.custom_key': { id: 'Kunci kustom', en: 'Custom key' },
  'upload.key_placeholder': { id: 'contoh: rahasia123', en: 'e.g. mysecret123' },
  'upload.key_auto_hint': { id: 'Kosongkan untuk kunci otomatis', en: 'Leave empty for auto-generated key' },
  'upload.key_min': { id: 'Minimal 6 karakter', en: 'Minimum 6 characters' },
  'upload.key_max': { id: 'Maksimal 64 karakter', en: 'Maximum 64 characters' },
  'upload.file_too_large': { id: 'File terlalu besar (maks 500MB)', en: 'File is too large (max 500MB)' },
  'upload.file_skipped': { id: 'file dilewati karena melebihi 500MB', en: 'file(s) skipped for exceeding 500MB' },
  'upload.key_alpha': { id: 'Hanya huruf dan angka', en: 'Letters and numbers only' },
  'upload.url_preview': { id: 'URL Bin:', en: 'Bin URL:' },
  'upload.drag': { id: 'Seret & Lepas file di sini', en: 'Drag & Drop files here' },
  'upload.drag_hot': { id: 'Lepaskan file sekarang', en: 'Drop files now' },
  'upload.browse': { id: 'atau klik untuk pilih file', en: 'or click to browse' },
  'upload.limits': { id: 'maks 500MB per file • 100 file per bin • hapus 7 hari', en: 'max 500MB per file • up to 100 files per bin • 7-day expiry' },
  'upload.encrypted': { id: 'Terenkripsi', en: 'Encrypted' },
  'upload.expiry': { id: 'Hapus 7 hari', en: '7-day expiry' },
  'upload.no_signup': { id: 'Tanpa daftar', en: 'No sign-up' },
  'upload.created': { id: 'Bin Dibuat', en: 'Bin Created' },
  'upload.copy': { id: 'Salin Link', en: 'Copy Link' },
  'upload.copied': { id: 'Tersalin', en: 'Copied' },
  'upload.view': { id: 'Lihat Bin', en: 'View Bin' },
  'upload.all_done': { id: 'Semua file terupload', en: 'All files uploaded' },
  'upload.uploading': { id: 'Mengupload file...', en: 'Uploading files...' },
  'upload.done': { id: 'selesai', en: 'done' },
  'upload.view_bin': { id: 'Buka Halaman Bin', en: 'Open Bin Page' },
  'upload.redirecting': { id: 'Semua file selesai. Membuka bin...', en: 'All files uploaded. Opening bin...' },
  'upload.leave_warning': { id: 'Upload masih berjalan', en: 'Upload is still in progress' },
  'upload.leave_confirm': { id: 'Pindah halaman akan membatalkan upload yang belum selesai. Tetap lanjut?', en: 'Leaving this page will cancel unfinished uploads. Continue anyway?' },
  'upload.leave_yes': { id: 'Ya, lanjut', en: 'Yes, continue' },
  'upload.leave_no': { id: 'Tunggu dulu', en: 'Wait' },
  'upload.min_chars': { id: 'Minimal 5 karakter', en: 'Minimum 5 characters' },
  'upload.max_chars': { id: 'Maksimal 40 karakter', en: 'Maximum 40 characters' },
  'upload.alpha_only': { id: 'Hanya huruf dan angka', en: 'Letters and numbers only' },
  'upload.name_taken': { id: 'Nama bin sudah dipakai', en: 'Bin name already taken' },
  'upload.failed': { id: 'Gagal membuat bin', en: 'Failed to create bin' },
  'upload.conn_fail': { id: 'Koneksi gagal', en: 'Connection failed' },

  'features.title': { id: 'Cara FileBin Bekerja', en: 'How FileBin Handles Your Files' },
  'features.subtitle': { id: 'Transfer langsung, batas jelas, tanpa akun.', en: 'Direct transfers, clear limits, no accounts.' },
  'features.f1.title': { id: 'Penyimpanan Terdesentralisasi', en: 'Decentralized Storage' },
  'features.f1.desc': { id: 'File disimpan di jaringan Storj dan dienkripsi secara default tanpa bergantung pada satu server tunggal.', en: 'Files are stored on Storj and encrypted by default without relying on a single server.' },
  'features.f2.title': { id: 'Unduh Semua sebagai ZIP', en: 'Download All as ZIP' },
  'features.f2.desc': { id: 'Kemas seluruh file di dalam satu bin menjadi satu arsip ZIP langsung di browser kamu.', en: 'Package every file in a bin into a single ZIP archive directly in your browser.' },
  'features.f3.title': { id: 'Otomatis Terhapus 7 Hari', en: '7-Day Auto-Expire' },
  'features.f3.desc': { id: 'Setiap bin dan filenya otomatis kedaluwarsa lalu dibersihkan setelah 7 hari.', en: 'Every bin and its files expire and are cleaned up automatically after 7 days.' },
  'features.f4.title': { id: 'Tanpa Akun & Tanpa Iklan', en: 'No Account, No Ads' },
  'features.f4.desc': { id: 'Upload dan bagikan langsung tanpa mendaftar. Akses pemilik dikendalikan lewat kunci bin.', en: 'Upload and share immediately without signing up. Owner actions are protected by a bin key.' },
  'features.f5.title': { id: 'URL Bin yang Rapi', en: 'Readable Bin URLs' },
  'features.f5.desc': { id: 'Kelompokkan hingga 100 file dalam satu bin dengan URL acak atau nama kustom pilihanmu.', en: 'Group up to 100 files in one bin with an auto-generated or custom URL.' },
  'features.f6.title': { id: 'Upload Langsung ke Storage', en: 'Direct Presigned Uploads' },
  'features.f6.desc': { id: 'File dikirim langsung dari browser ke Storj lewat URL presigned tanpa melewati server web.', en: 'Files transfer straight from your browser to Storj via presigned URLs without passing through the web server.' },

  'bin.loading': { id: 'Memuat bin...', en: 'Loading bin...' },
  'bin.not_found': { id: 'Bin tidak ditemukan', en: 'Bin not found' },
  'bin.expired': { id: 'Bin ini sudah kedaluwarsa', en: 'This bin has expired' },
  'bin.expired_desc': { id: 'File otomatis dihapus setelah 7 hari.', en: 'Files are automatically deleted after 7 days.' },
  'bin.not_found_desc': { id: 'Bin yang kamu cari tidak ada atau sudah dihapus.', en: 'The bin you are looking for does not exist or was deleted.' },
  'bin.go_home': { id: 'Kembali ke Beranda', en: 'Go Back Home' },
  'bin.back': { id: 'Kembali', en: 'Back' },
  'bin.created': { id: 'Dibuat', en: 'Created' },
  'bin.files': { id: 'File', en: 'Files' },
  'bin.no_files': { id: 'Belum ada file di bin ini', en: 'No files in this bin yet' },
  'bin.no_files_desc': { id: 'Upload file ke bin ini menggunakan area upload di atas.', en: 'Upload files using the dropzone above to populate this bin.' },
  'bin.no_files_viewer': { id: 'Pemilik belum mengunggah file ke bin ini.', en: 'The owner has not uploaded any files to this bin yet.' },
  'bin.upload_files': { id: 'Upload File Tambahan', en: 'Upload More Files' },
  'bin.syncing': { id: 'Menyinkronkan file yang sedang diupload...', en: 'Syncing files being uploaded...' },
  'bin.copy_file_link': { id: 'Salin link file', en: 'Copy file link' },
  'bin.download_file': { id: 'Unduh file', en: 'Download file' },
  'bin.delete_file': { id: 'Hapus file', en: 'Delete file' },
  'bin.show_key': { id: 'Tampilkan kunci pemilik', en: 'Show owner key' },
  'bin.hide_key': { id: 'Sembunyikan kunci pemilik', en: 'Hide owner key' },
  'bin.file_expires': { id: 'Kedaluwarsa', en: 'Expires' },
  'bin.delete_bin': { id: 'Hapus Bin', en: 'Delete Bin' },
  'bin.download_zip': { id: 'Unduh ZIP', en: 'Download ZIP' },
  'bin.confirm_delete': { id: 'Hapus bin ini dan semua filenya? Tidak bisa dibatalkan.', en: 'Delete this entire bin and all its files? This cannot be undone.' },
  'bin.confirm_delete_file': { id: 'Hapus file ini?', en: 'Delete this file?' },

  'footer.copy': { id: 'Taruh. Bagikan. Selesai.', en: 'Drop. Share. Done.' },
  'footer.pause_marquee': { id: 'Jeda animasi pita', en: 'Pause tape marquee' },
  'footer.play_marquee': { id: 'Jalankan animasi pita', en: 'Play tape marquee' },

  'about.badge': { id: 'Tentang FileBin', en: 'About FileBin' },
  'about.title': { id: 'FileBin', en: 'FileBin' },
  'about.lead': { id: 'berbagi file sementara tanpa akun', en: 'temporary file sharing without accounts' },
  'about.what.title': { id: 'Apa itu FileBin?', en: 'What is FileBin?' },
  'about.what.desc': { id: 'FileBin adalah layanan berbagi file berbasis web. Upload file, dapatkan link, lalu bagikan ke siapa saja. File dikelompokkan dalam "bin" dengan URL unik. Tidak perlu akun, tidak ada iklan.', en: 'FileBin is a web-based file sharing service. Upload files, get a link, and share it with anyone. Files are grouped into a "bin" with a unique URL. No account required, no ads.' },
  'about.how.title': { id: 'Bagaimana cara kerjanya?', en: 'How does it work?' },
  'about.how.1': { id: 'Upload satu atau beberapa file melalui drag & drop atau klik', en: 'Upload one or more files via drag & drop or click' },
  'about.how.2': { id: 'Sebuah "bin" otomatis dibuat dengan URL unik (atau nama kustom)', en: 'A "bin" is automatically created with a unique URL (or custom name)' },
  'about.how.3': { id: 'Bagikan link bin ke siapa saja', en: 'Share the bin link with anyone' },
  'about.how.4': { id: 'Penerima bisa download file satu per satu atau semua sekaligus sebagai ZIP', en: 'Recipients can download files individually or all at once as ZIP' },
  'about.how.5': { id: 'Bin otomatis terhapus setelah 7 hari', en: 'Bins are automatically deleted after 7 days' },
  'about.why.title': { id: 'Kenapa gratis?', en: 'Why is it free?' },
  'about.why.desc': { id: 'File disimpan di Storj, jaringan penyimpanan terdesentralisasi. Metadata disimpan di Firebase. Biaya operasional tetap rendah sehingga layanan ini ditawarkan gratis. Jika suatu saat perlu perubahan biaya, halaman ini akan diperbarui lebih dulu.', en: 'Files are stored on Storj, a decentralized storage network, and metadata is stored in Firebase. Operating costs stay low enough to offer the service for free. If funding becomes necessary later, this page will be updated first.' },
  'about.principles.title': { id: 'Prinsip kami', en: 'Our principles' },
  'about.principles.1': { id: 'Tanpa iklan dan tanpa pelacakan berlebihan', en: 'No ads and no excessive tracking' },
  'about.principles.2': { id: 'Tidak perlu akun: upload langsung tanpa daftar', en: 'No account needed: upload directly without signing up' },
  'about.principles.3': { id: 'File terenkripsi di penyimpanan terdesentralisasi', en: 'Files encrypted on decentralized storage' },
  'about.principles.4': { id: 'Auto-expire 7 hari supaya file sementara tidak menumpuk', en: '7-day auto-expire so temporary files do not linger' },
  'about.principles.5': { id: 'Kode sumber terbuka dan transparan', en: 'Open-source and transparent code' },
  'about.tech.title': { id: 'Teknologi', en: 'Technology' },
  'about.tech.desc': { id: 'FileBin dibangun dengan stack open-source berikut:', en: 'FileBin is built with the following open-source stack:' },
  'about.opensource.title': { id: 'Open Source', en: 'Open Source' },
  'about.opensource.desc': { id: 'FileBin terinspirasi dari proyek Filebin2 oleh espebra. Kode sumber tersedia di GitHub di bawah lisensi MIT.', en: 'FileBin is inspired by the Filebin2 project by espebra. Source code is available on GitHub under the MIT license.' },
  'about.home': { id: 'Kembali ke Beranda', en: 'Back to Home' },

  'terms.badge': { id: 'Syarat & Ketentuan', en: 'Terms & Conditions' },
  'terms.title': { id: 'Syarat dan Ketentuan', en: 'Terms and Conditions' },
  'terms.lead': { id: 'baca dulu sebelum pakai', en: 'please read before using' },
  'terms.intro': {
    id: 'Syarat dan ketentuan ini ("Perjanjian") menetapkan ketentuan umum penggunaan website ini ("Website" atau "Layanan") dan layanan terkait lainnya. Perjanjian ini berlaku secara hukum antara Anda ("Pengguna") dan operator Website ini ("Operator", "kami"). Dengan mengakses dan menggunakan Website serta Layanan, Anda mengakui bahwa Anda telah membaca, memahami, dan setuju untuk terikat oleh ketentuan Perjanjian ini.',
    en: 'These terms and conditions ("Agreement") set forth the general terms and conditions of your use of this website ("Website" or "Service") and any of its related services. This Agreement is legally binding between you ("User") and this Website operator ("Operator", "we", "us"). By accessing and using the Website and Services, you acknowledge that you have read, understood, and agree to be bound by the terms of this Agreement.',
  },
  'terms.content.title': { id: 'Konten Pengguna', en: 'User Content' },
  'terms.content.desc': {
    id: 'Kami tidak memiliki data, informasi, atau materi ("Konten") yang Anda kirimkan di Website. Anda bertanggung jawab penuh atas akurasi, kualitas, integritas, legalitas, dan hak kekayaan intelektual dari semua Konten yang dikirimkan. Kami berhak, namun tidak berkewajiban, untuk memantau dan meninjau Konten di Website. Kami berhak menolak atau menghapus Konten kapan saja atas kebijakan kami sendiri.',
    en: 'We do not own any data, information or material ("Content") that you submit on the Website. You shall have sole responsibility for the accuracy, quality, integrity, legality, and intellectual property ownership of all submitted Content. We may, but have no obligation to, monitor and review the Content on the Website. We have the right to refuse or remove any Content at any time at our sole discretion.',
  },
  'terms.backup.title': { id: 'Cadangan Data', en: 'Backups' },
  'terms.backup.desc': {
    id: 'Kami tidak bertanggung jawab atas Konten yang ada di Website. Dalam keadaan apapun kami tidak bertanggung jawab atas kehilangan Konten. Merupakan tanggung jawab Anda untuk memelihara cadangan Konten Anda sendiri. File otomatis terhapus setelah 7 hari dan tidak dapat dipulihkan.',
    en: 'We are not responsible for the Content residing on the Website. In no event shall we be held liable for any loss of any Content. It is your sole responsibility to maintain appropriate backup of your Content. Files are automatically deleted after 7 days and cannot be recovered.',
  },
  'terms.prohibited.title': { id: 'Penggunaan yang Dilarang', en: 'Prohibited Uses' },
  'terms.prohibited.desc': {
    id: 'Anda dilarang menggunakan Website dan Layanan untuk:',
    en: 'You are prohibited from using the Website and Services for:',
  },
  'terms.prohibited.1': { id: 'Tujuan yang melanggar hukum', en: 'Any unlawful purpose' },
  'terms.prohibited.2': { id: 'Melanggar hak kekayaan intelektual pihak lain', en: 'Infringing upon intellectual property rights of others' },
  'terms.prohibited.3': { id: 'Mengunggah virus atau kode berbahaya', en: 'Uploading viruses or any malicious code' },
  'terms.prohibited.4': { id: 'Spam, phishing, atau aktivitas penipuan', en: 'Spam, phishing, or fraudulent activities' },
  'terms.prohibited.5': { id: 'Menyimpan atau mendistribusikan konten ilegal', en: 'Storing or distributing illegal content' },
  'terms.prohibited.6': { id: 'Mengganggu keamanan atau operasional Website', en: 'Interfering with the security or operation of the Website' },
  'terms.liability.title': { id: 'Batasan Tanggung Jawab', en: 'Limitation of Liability' },
  'terms.liability.desc': {
    id: 'Dalam keadaan apapun Operator tidak akan bertanggung jawab kepada siapapun atas kerugian tidak langsung, insidental, khusus, atau konsekuensial (termasuk kerugian atas hilangnya keuntungan, pendapatan, data, atau gangguan bisnis) yang timbul dari penggunaan Website dan Layanan.',
    en: 'In no event will the Operator be liable to any person for any indirect, incidental, special, punitive, or consequential damages (including damages for lost profits, revenue, data, or business interruption) arising from the use of the Website and Services.',
  },
  'terms.changes.title': { id: 'Perubahan dan Amendemen', en: 'Changes and Amendments' },
  'terms.changes.desc': {
    id: 'Kami berhak mengubah Perjanjian ini kapan saja, berlaku setelah versi terbaru dipublikasikan di Website. Penggunaan berkelanjutan setelah perubahan merupakan persetujuan Anda terhadap perubahan tersebut.',
    en: 'We reserve the right to modify this Agreement at any time, effective upon posting of an updated version on the Website. Continued use of the Website and Services after any such changes shall constitute your consent to such changes.',
  },
  'terms.acceptance.title': { id: 'Penerimaan Ketentuan', en: 'Acceptance of Terms' },
  'terms.acceptance.desc': {
    id: 'Anda mengakui bahwa Anda telah membaca Perjanjian ini dan menyetujui semua syarat dan ketentuannya. Dengan mengakses dan menggunakan Website dan Layanan, Anda setuju untuk terikat oleh Perjanjian ini.',
    en: 'You acknowledge that you have read this Agreement and agree to all its terms and conditions. By accessing and using the Website and Services you agree to be bound by this Agreement.',
  },
  'terms.updated': { id: 'Terakhir diperbarui', en: 'Last updated' },

  'err.create_bin': { id: 'Gagal membuat bin penyimpanan. Coba lagi.', en: 'Failed to create storage bin. Please try again.' },
  'err.upload': { id: 'File gagal diupload. Coba lagi.', en: 'File upload failed. Please try again.' },
  'err.upload_storage': { id: 'Penyimpanan sedang bermasalah. Coba beberapa saat lagi.', en: 'Storage is having issues. Please try again in a moment.' },
  'err.bin_not_found': { id: 'Tempat penyimpanan tidak ditemukan.', en: 'Storage bin not found.' },
  'err.bin_expired': { id: 'Sudah kedaluwarsa. File otomatis dihapus setelah 7 hari.', en: 'Already expired. Files are auto-deleted after 7 days.' },
  'err.file_too_large': { id: 'Ukuran file melebihi batas maksimal 500MB.', en: 'File size exceeds the 500MB limit.' },
  'err.bin_full': { id: 'Bin sudah penuh (maksimal 100 file).', en: 'Bin is full (maximum 100 files).' },
  'err.bin_readonly': { id: 'Bin ini sudah dikunci dan tidak bisa ditambah file lagi.', en: 'This bin is locked and cannot accept new files.' },
  'err.name_taken': { id: 'Nama sudah dipakai orang lain. Coba nama lain.', en: 'Name is already taken. Try a different one.' },
  'err.connection': { id: 'Koneksi terputus. Periksa internet kamu.', en: 'Connection lost. Please check your internet.' },
  'err.server': { id: 'Server sedang sibuk. Coba lagi beberapa saat.', en: 'Server is busy. Please try again shortly.' },
  'err.rate_limit': { id: 'Terlalu banyak permintaan. Tunggu beberapa detik lalu coba lagi.', en: 'Too many requests. Wait a few seconds and try again.' },
  'err.storage_full': { id: 'Ruang penyimpanan penuh. Upload ditutup sementara.', en: 'Storage is full. Uploads are temporarily closed.' },

  'storage.locked_title': { id: 'Upload Ditutup Sementara', en: 'Uploads Temporarily Closed' },
  'storage.locked_desc': {
    id: 'Sisa ruang penyimpanan saat ini terlalu sedikit untuk menerima upload baru. Upload akan dibuka kembali otomatis setelah file lama kedaluwarsa (7 hari) atau dibersihkan admin.',
    en: 'Remaining storage space is too low to accept new uploads. Uploads reopen automatically once older files expire (7 days) or are cleaned up by an admin.',
  },
  'storage.remaining': { id: 'Sisa ruang', en: 'Remaining' },
  'storage.minimum': { id: 'Batas minimum', en: 'Minimum required' },
  'err.delete_file': { id: 'Gagal menghapus file. Coba lagi.', en: 'Failed to delete file. Please try again.' },
  'err.delete_bin': { id: 'Gagal menghapus bin. Coba lagi.', en: 'Failed to delete bin. Please try again.' },
  'err.zip': { id: 'Gagal membuat ZIP. Coba lagi.', en: 'Failed to create ZIP. Please try again.' },
  'err.download': { id: 'Gagal mengunduh file. Coba lagi.', en: 'Failed to download file. Please try again.' },

  'confirm.delete_file': { id: 'Hapus file ini?', en: 'Delete this file?' },
  'confirm.delete_file_desc': { id: 'File yang sudah dihapus tidak bisa dikembalikan.', en: 'Deleted files cannot be recovered.' },
  'confirm.delete_bin': { id: 'Hapus bin ini?', en: 'Delete this bin?' },
  'confirm.delete_bin_desc': { id: 'Semua file di dalamnya ikut terhapus dan tidak bisa dikembalikan.', en: 'All files inside will also be deleted and cannot be recovered.' },
  'confirm.zip': { id: 'Download semua file sebagai ZIP?', en: 'Download all files as ZIP?' },
  'confirm.zip_desc': { id: 'Semua file akan diunduh lalu dikemas menjadi satu file ZIP di browser kamu.', en: 'All files will be downloaded and packaged into a single ZIP file in your browser.' },
  'confirm.yes': { id: 'Ya, lanjut', en: 'Yes, proceed' },
  'confirm.no': { id: 'Batal', en: 'Cancel' },
  'confirm.delete_yes': { id: 'Ya, hapus', en: 'Yes, delete' },
  'confirm.download_yes': { id: 'Ya, download', en: 'Yes, download' },

  'success.upload': { id: 'File berhasil diupload', en: 'File uploaded successfully' },
  'success.delete_file': { id: 'File berhasil dihapus', en: 'File deleted successfully' },
  'success.delete_bin': { id: 'Bin berhasil dihapus', en: 'Bin deleted successfully' },
  'success.copy': { id: 'Link berhasil disalin', en: 'Link copied' },

  'zip.preparing': { id: 'Mempersiapkan...', en: 'Preparing...' },
  'zip.downloading': { id: 'Mengunduh', en: 'Downloading' },
  'zip.creating': { id: 'Membuat ZIP...', en: 'Creating ZIP...' },
  'zip.done': { id: 'ZIP siap', en: 'ZIP ready' },
  'zip.of': { id: 'dari', en: 'of' },

  'owner.badge': { id: 'Pemilik', en: 'Owner' },
  'owner.viewer': { id: 'Pengunjung', en: 'Viewer' },
  'owner.unlock': { id: 'Buka Kunci Bin', en: 'Unlock Bin' },
  'owner.unlock_desc': { id: 'Masukkan kunci pemilik untuk mendapatkan akses penuh (upload dan hapus file).', en: 'Enter the owner key to get full access (upload and delete files).' },
  'owner.key_placeholder': { id: 'Masukkan kunci pemilik...', en: 'Enter owner key...' },
  'owner.wrong_key': { id: 'Kunci salah, coba lagi.', en: 'Wrong key, try again.' },
  'owner.unlocked': { id: 'Berhasil. Kamu sekarang memiliki akses pemilik bin ini.', en: 'Success. You now have owner access to this bin.' },
  'owner.key_label': { id: 'Kunci Pemilik', en: 'Owner Key' },
  'owner.key_hint': { id: 'Simpan kunci ini untuk mengelola bin dari perangkat lain.', en: 'Save this key to manage this bin from another device.' },
  'owner.copy_key': { id: 'Salin Kunci', en: 'Copy Key' },
  'owner.readonly_hint': { id: 'Kamu hanya bisa melihat dan mengunduh file. Untuk upload atau hapus, masukkan kunci pemilik.', en: 'You can only view and download files. To upload or delete, enter the owner key.' },
  'err.not_owner': { id: 'Kamu bukan pemilik bin ini.', en: 'You are not the owner of this bin.' },

  'api.badge': { id: 'Dokumentasi API', en: 'API Documentation' },
  'api.title': { id: 'FileBin API', en: 'FileBin API' },
  'api.lead': { id: 'referensi endpoint lengkap', en: 'complete endpoint reference' },
  'api.base.title': { id: 'Base URL', en: 'Base URL' },
  'api.base.desc': { id: 'Semua request memakai base URL berikut. Response selalu berupa JSON.', en: 'All requests use the base URL below. Responses are always JSON.' },
  'api.auth.title': { id: 'Autentikasi', en: 'Authentication' },
  'api.auth.desc': { id: 'Endpoint baca (lihat & download) terbuka untuk umum. Endpoint yang mengubah data (upload, hapus) butuh kunci pemilik via header. Kunci ini hanya dikembalikan sekali saat bin dibuat, jadi simpan baik-baik.', en: 'Read endpoints (view & download) are public. Mutating endpoints (upload, delete) require the owner key via header. The key is returned once at bin creation, so store it safely.' },
  'api.endpoints.title': { id: 'Daftar Endpoint', en: 'Endpoint List' },
  'api.create.title': { id: 'Buat Bin', en: 'Create Bin' },
  'api.create.desc': { id: 'Membuat bin baru. Nama dan kunci opsional, dan otomatis dibuat jika kosong. Response berisi ownerKey yang hanya muncul di sini.', en: 'Creates a new bin. Name and key are optional and auto-generated if omitted. The response contains ownerKey, returned only here.' },
  'api.create.note': { id: 'Penting: ownerKey hanya dikembalikan saat bin dibuat. Endpoint lain tidak akan pernah menampilkannya.', en: 'Important: ownerKey is only returned at bin creation. No other endpoint will ever expose it.' },
  'api.get.title': { id: 'Lihat Bin', en: 'Get Bin' },
  'api.get.desc': { id: 'Mengambil detail bin dan daftar filenya. Kirim header kunci pemilik agar field isOwner bernilai true.', en: 'Fetches bin details and file list. Send the owner key header so isOwner is true.' },
  'api.upload.title': { id: 'Upload File', en: 'Upload File' },
  'api.upload.desc': { id: 'Upload berjalan dua tahap. Tahap 1 meminta URL presigned ke server, lalu tahap 2 mengirim file langsung ke storage tanpa melewati server web kami.', en: 'Upload runs in two steps. Step 1 asks the server for a presigned URL, and step 2 sends the file straight to storage without passing through our web server.' },
  'api.upload.step1': { id: 'Tahap 1: minta URL upload', en: 'Step 1: request upload URL' },
  'api.upload.sanitize': { id: 'Nama file disanitasi otomatis: path ("/", "\\"), kutip, kontrol karakter dan titik di awal dibuang, panjang dibatasi 180 karakter. fileSize harus integer positif dan sama persis dengan ukuran file yang dikirim; jika tidak, Storj menolak upload (403).', en: 'File names are sanitized automatically: path separators ("/", "\\"), quotes, control characters and leading dots are stripped, length capped at 180 characters. fileSize must be a positive integer matching the exact bytes sent; otherwise Storj rejects the upload (403).' },
  'api.upload.step2': { id: 'Tahap 2: kirim file ke URL presigned', en: 'Step 2: send file to presigned URL' },
  'api.download.title': { id: 'Download File', en: 'Download File' },
  'api.download.desc': { id: 'Pakai URL berisi nama file supaya hasil download tetap memakai nama aslinya. Endpoint ini redirect ke URL presigned, jadi curl butuh flag -L. wget dan browser mengikuti redirect otomatis.', en: 'Use the URL containing the filename so downloads keep their original name. This endpoint redirects to a presigned URL, so curl needs the -L flag. wget and browsers follow redirects automatically.' },
  'api.zip.title': { id: 'Download sebagai ZIP', en: 'Download as ZIP' },
  'api.zip.desc': { id: 'Endpoint ini mengembalikan daftar URL presigned, bukan file ZIP jadi. Klien mengunduh tiap file lalu mengemasnya sendiri, jadi server tidak terbebani.', en: 'This endpoint returns a list of presigned URLs, not a finished ZIP. The client downloads each file and packages it locally, keeping the server unburdened.' },
  'api.delfile.title': { id: 'Hapus File', en: 'Delete File' },
  'api.delfile.desc': { id: 'Menghapus satu file dari bin. Butuh header kunci pemilik.', en: 'Removes a single file from the bin. Requires the owner key header.' },
  'api.delbin.title': { id: 'Hapus Bin', en: 'Delete Bin' },
  'api.delbin.desc': { id: 'Menghapus bin beserta seluruh filenya dari storage. Butuh header kunci pemilik.', en: 'Deletes the bin and all its files from storage. Requires the owner key header.' },
  'api.limits.title': { id: 'Batasan', en: 'Limits' },
  'api.errors.title': { id: 'Kode Error', en: 'Error Codes' },
  'api.cors.title': { id: 'Catatan CORS untuk Storj', en: 'CORS Note for Storj' },
  'api.cors.desc': { id: 'Upload langsung dari browser butuh CORS diaktifkan pada bucket Storj kamu. Tanpa ini, tahap 2 upload akan diblokir browser.', en: 'Direct browser uploads require CORS enabled on your Storj bucket. Without it, step 2 of the upload will be blocked by the browser.' },
  'api.request': { id: 'Request', en: 'Request' },
  'api.response': { id: 'Response', en: 'Response' },
  'api.example': { id: 'Contoh', en: 'Example' },
  'api.copy': { id: 'Salin', en: 'Copy' },
  'api.copied': { id: 'Tersalin', en: 'Copied' },
  'api.toc': { id: 'Daftar Isi', en: 'Contents' },
  'api.home': { id: 'Kembali ke Beranda', en: 'Back to Home' },

  'qr.title': { id: 'Scan untuk Buka', en: 'Scan to Open' },
  'qr.scan_hint': { id: 'Arahkan kamera HP ke kode QR untuk membuka bin ini.', en: 'Point your phone camera at the QR code to open this bin.' },
  'qr.close': { id: 'Tutup dialog QR', en: 'Close QR dialog' },
  'qr.copy_url': { id: 'Salin URL bin', en: 'Copy bin URL' },
  'qr.button': { id: 'QR Code', en: 'QR Code' },

  'notfound.title': { id: 'Halaman tidak ditemukan', en: 'Page not found' },
  'notfound.desc': {
    id: 'Alamat yang kamu buka tidak ada, salah ketik, atau bin sudah otomatis terhapus setelah 7 hari.',
    en: 'The address you opened does not exist, was mistyped, or the bin expired after 7 days.',
  },
  'notfound.home': { id: 'Kembali ke Beranda', en: 'Back to Home' },
  'notfound.api': { id: 'Dokumentasi API', en: 'API Documentation' },
} as const;

type TranslationKey = keyof typeof translations;

interface LangContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TranslationKey) => string;
}

const LangContext = createContext<LangContextType>({
  lang: 'id',
  setLang: () => {},
  t: (key) => key,
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('id');

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = useCallback((key: TranslationKey): string => {
    return translations[key]?.[lang] || key;
  }, [lang]);

  return (
    <MotionConfig reducedMotion="user">
      <LangContext.Provider value={{ lang, setLang, t }}>
        {children}
      </LangContext.Provider>
    </MotionConfig>
  );
}

export function useLang() {
  return useContext(LangContext);
}

# Backlog Fase 1 — Hardening Offline

**Tujuan:** antrean tidak kehilangan atau menggandakan data pada jaringan putus-nyambung, sesi kedaluwarsa, restart, dan multi-tab.
**Perkiraan:** 7–10 hari engineering + 3–4 hari QA.
**Prasyarat:** D1 (batas offline) dan D4/D5 (backup/rollback) disetujui.

## Status implementasi

P0 nomor 1–9 sudah diimplementasikan pada 4 Desember 2026:

- [x] Idempotensi sesi (`clientId` + unique index per user)
- [x] State machine antrean dan dialog item gagal (retry/buang)
- [x] Pause/resume saat 401 dengan pemberitahuan login
- [x] Backoff eksponensial dan retry timer
- [x] `complete` diblokir jika ada foto/AR gagal
- [x] Web Locks untuk sinkronisasi lintas tab
- [x] Sinkronisasi sesi lokal resumable (`serverId`, `uploadedSides`)
- [x] Test offline dengan `fake-indexeddb` (51 test Vitest total)
- [x] Kompresi foto quick capture dan pesan 413

Verifikasi lokal: dua `POST /api/measure/sessions` dengan `clientId` yang sama mengembalikan 201 lalu 200 dengan ID yang sama, dan hanya satu baris tersimpan. `fake-indexeddb` mencakup 401, 503, 400, dependency `complete`, 404 hapus foto, quick capture 401, dan resume sesi lokal.

Belum termasuk: shell `/offline` (P1), telemetri (P1), dan uji perangkat fisik (Fase 3).

## P0 — wajib sebelum pilot

### 1. Idempotensi pembuatan sesi ukur

**Masalah:** `POST /measure/sessions` selalu membuat baris baru. Jika respons hilang setelah server menyimpan, percobaan berikutnya membuat sesi kedua. `syncLocalSession` menyimpan `serverId` setelah request, sehingga kegagalan penyimpanan lokal juga memicu duplikasi.

**Perubahan:**

- Tambah `clientId` UUID pada `measurement_sessions` dengan unique index per user.
- `POST /api/measure/sessions` menerima `clientId`; jika sudah ada, kembalikan sesi tersebut (200), bukan membuat baru.
- `LocalSession` menyimpan `clientId` sejak dibuat; `syncLocalSession` mengirimkannya.
- Terapkan pola yang sama pada quick capture yang sudah memakai `clientId`.

**File:** `app/controllers/measurements_controller.ts`, `database/migrations/*`, `inertia/lib/offline/db.ts`, `inertia/lib/offline/sync.ts`.
**Acceptance:** dua POST dengan `clientId` sama menghasilkan satu sesi; test unit + integrasi.

### 2. State machine antrean dan error per item

**Masalah:** `OutboxItem` tidak punya status; `attempts` tidak dipakai; UI hanya menampilkan error pertama.

**Perubahan:**

- Tambah `status: pending | sending | failed | blocked_auth | done`, `nextAttemptAt`, `lastError`.
- Tampilkan daftar item gagal dengan aksi **Retry** dan **Buang**.
- Jangan hapus item sebelum server mengonfirmasi sukses.
- `deletePhoto` yang mengembalikan 404 diperlakukan sebagai sukses (tujuan sudah tercapai).

**File:** `inertia/lib/offline/db.ts`, `inertia/lib/offline/sync.ts`, `inertia/components/measure/measure_session_page.tsx`.
**Acceptance:** setiap item punya status yang bisa dilihat; retry tidak menduplikasi; discard eksplisit.

### 3. Pause/resume saat 401 atau sesi kedaluwarsa

**Masalah:** `isNetworkError` menganggap 4xx sebagai kegagalan permanen; 401 menandai item gagal tanpa mengarahkan login.

**Perubahan:**

- Deteksi 401/419: hentikan antrean, set `blocked_auth`, tampilkan dialog login.
- Setelah login berhasil, reset status ke `pending` dan lanjutkan otomatis.
- Jangan menaikkan `attempts` untuk 401.
- Pertimbangkan memperpanjang sesi untuk perangkat lapangan; keputusan terpisah.

**File:** `inertia/lib/offline/db.ts:162-167`, `sync.ts:48-65`, `inertia/helpers/axios.ts`.
**Acceptance:** uji 401 di tengah antrean → login → antrean selesai tanpa kehilangan/duplikasi.

### 4. Retry backoff dan pemicu berkala

**Masalah:** retry hanya terjadi saat event `online` atau halaman dibuka; API 5xx saat “online” membuat antrean diam.

**Perubahan:**

- Backoff eksponensial + jitter (mis. 5s, 15s, 60s, 5m; maksimum 30m).
- Retry saat `visibilitychange`, `online`, dan timer internal.
- Hormati `Retry-After` untuk 429.
- Tetap berhenti pada 4xx non-auth sampai pengguna memperbaiki data.

**File:** `sync.ts`.
**Acceptance:** simulasi 502 berulang → item dicoba ulang dengan jeda, tidak hilang.

### 5. Urutan dan ketergantungan item

**Masalah:** `complete` bisa terkirim meski foto yang dibutuhkan gagal; jika foto redundan, sesi selesai tanpa foto tersebut.

**Perubahan:**

- Definisikan ketergantungan per sesi: `complete` menunggu semua item foto/AR yang bukan `failed`.
- Jika foto gagal tetapi sumbu sudah lengkap, tampilkan peringatan dan minta konfirmasi sebelum menyelesaikan.
- Jika sumbu belum lengkap, blokir `complete` dan tampilkan aksi perbaikan.

**File:** `sync.ts`, `measure_session_page.tsx`, `measurements_controller.ts`.
**Acceptance:** foto 4xx yang dibutuhkan tidak menghasilkan sesi selesai; complete tidak terkirim mendahului foto.

### 6. Lock lintas tab

**Masalah:** guard `running` adalah variabel modul per tab.

**Perubahan:**

- Gunakan Web Locks API (`navigator.locks.request('dsi-outbox-sync', ...)`) dengan fallback `BroadcastChannel` leader election.
- Uji dua tab yang menekan Sinkronkan bersamaan.

**File:** `sync.ts`.
**Acceptance:** hanya satu tab mengirim; tab lain menunggu dan menyegarkan status.

### 7. Sinkronisasi sesi lokal yang resumable

**Masalah:** `syncLocalSession` mengunggah semua foto setiap percobaan; kegagalan di tengah mengulang dari awal.

**Perubahan:**

- Simpan `serverId` segera setelah create (dengan `clientId`).
- Simpan `uploadedSides` per sesi lokal; lewati sisi yang sudah sukses.
- Kirim `complete` hanya setelah semua sisi yang dibutuhkan terunggah.
- Hapus sesi lokal hanya setelah server mengonfirmasi.

**File:** `inertia/lib/offline/db.ts`, `sync.ts`, `offline_session_workspace.tsx`.
**Acceptance:** putus koneksi setelah foto ke-2 → percobaan berikutnya hanya mengunggah sisanya.

### 8. Test otomatis offline

**Masalah:** tidak ada test untuk `offline/db.ts` dan `sync.ts`.

**Perubahan:**

- Unit test dengan `fake-indexeddb` untuk enqueue/list/update/remove, 401, 5xx, 4xx, retry.
- Playwright untuk skenario jaringan: offline, timeout, connection reset, 401, 413, dua tab.
- Test idempotensi sesi dan complete.

**Acceptance:** test berjalan di CI lokal; semua kasus T1–T8 di `05-pilot-and-decisions.md` tercakup.

### 9. Batas payload quick capture

**Masalah:** satu request multipart berisi hingga 10 foto; bodyparser membatasi 20 MB, sementara foto bisa 15 MB masing-masing. 413 saat ini akan menjadi kegagalan permanen.

**Perubahan:**

- Kompres foto di klien sebelum masuk antrean (mis. `maxSizeMB: 2`, sisi maksimum 2200 px).
- Atau kirim foto per batch/terpisah dengan progres.
- Tangani 413 dengan pesan yang bisa ditindaklanjuti; jangan tandai item gagal permanen tanpa penjelasan.

**File:** `quick-capture-page.tsx`, `camera_capture_modal.tsx`, `config/bodyparser.ts`.
**Acceptance:** 10 foto tetap bisa disimpan; tidak ada antrean macet karena 413.

## P1 — setelah P0 stabil

### 10. Shell offline `/offline`

Sesuai D1: cache route statis, baca `localSessions` dan `quickItems`, tampilkan antrean. Halaman ber-data tetap online-only.
**File:** route baru, komponen Inertia, `public/sw.js`.
**Acceptance:** reload saat offline menampilkan pekerjaan lokal; tidak ada data sesi di HTML cache.

### 11. Label metode ukur yang akurat

Quick capture selalu menyimpan `manual_photo`; bedakan `photo_reference` dan `photo_manual` berdasarkan metadata referensi.
**File:** `quick-capture-page.tsx:311-333`, `item-measurement.tsx:27-32`, `types/model.type.ts`.
**Acceptance:** label dan ekspor menunjukkan metode sebenarnya.

### 12. Telemetri sinkronisasi

Event minimal untuk M1–M2 dan M8 (lihat `03-measurement-and-metrics.md`), tanpa foto/PII.
**Acceptance:** dashboard/query bisa menghitung item sukses, gagal, dan durasi.

### 13. Gerbang kualitas

- Tambahkan ignore ESLint untuk `public/vendor`, `database/schema.ts`, dan `mobile/android/app/build`.
- Perbaiki 155 error yang tersisa di source.
- Tambahkan CI (typecheck, test, build; lint setelah bersih).
  **Acceptance:** `npm run lint` lulus; CI hijau.

### 14. Standarkan package manager

Pilih `npm` (sesuai deploy), arsipkan `pnpm-lock.yaml`, dan pastikan build produksi memakai `build/node_modules` hasil `npm ci --omit=dev`.
**Acceptance:** tidak ada dua lockfile aktif; dependensi runtime tidak mengambil folder dev.

### 15. Kuota penyimpanan lokal

Deteksi `navigator.storage.estimate()`, peringatkan sebelum penuh, dan tampilkan error yang jelas saat penulisan IndexedDB gagal.
**Acceptance:** simulasi kuota penuh tidak menghilangkan data lama secara diam-diam.

## P2 — operasional

### 16. Backup terjadwal dan offsite

Pasang cron, checksum, lock, alert, dan salinan terenkripsi di luar VPS. Lihat `04-operations.md`.

### 17. Release layout dan rollback

Direktori rilis per deploy, symlink `current`, arsip otomatis, dan latihan rollback di staging.

### 18. Pembersihan file orphan

Saat unggah ulang sisi yang sama, file lama sudah dihapus. Tambahkan job pembersih untuk file yang tidak lagi direferensikan (kasus crash antara file move dan DB save).

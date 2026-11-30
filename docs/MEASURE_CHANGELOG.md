# DSI Ukur Objek — Dokumentasi Perubahan & Inventaris

**Versi dokumen:** 1.0  
**Tanggal:** 29 November 2026  
**Lingkungan live:** sumopod — `https://dsi-purchase.103-42-244-197.sslip.io/measure`  
**Status:** Mode B, backend, OpenCV, WebXR, PWA, dan offline queue sudah terpasang. Uji perangkat ARCore fisik masih tertunda.

---

## 1. Ringkasan

Fitur **Ukur Objek** adalah modul baru di aplikasi DSI Purchase untuk mengukur dimensi objek (Panjang × Lebar × Tinggi) dari foto atau AR.

Keputusan utama:

- **Tidak membuat aplikasi Laravel/Vue baru.** Modul dibangun di stack yang sudah berjalan: **AdonisJS 7 + Lucid/PostgreSQL + React 19 + Inertia + Ant Design + Vite**.
- Perhitungan klien ada di modul murni TypeScript yang bisa dites; backend **menghitung ulang** aturan kecukupan sebelum sesi diselesaikan.
- Pengukuran foto memakai **benda referensi** (kartu ATM/KTP, A4, penggaris 30 cm, custom) dan **homography** untuk koreksi perspektif.
- AR memakai **WebXR `immersive-ar` + hit-test** untuk browser yang mendukung; APK tetap memakai ARCore native untuk alur pembelian.
- PWA dapat di-install. Perubahan saat offline disimpan di **IndexedDB** lalu disinkronkan otomatis.

---

## 2. Alur fitur

### 2.1 Mode B — referensi (jalur utama)

1. Buat sesi dan isi nama objek.
2. Pilih sisi: Depan, Belakang, Kanan, Kiri, Atas, Bawah.
3. Ambil foto lewat kamera (`getUserMedia`) atau unggah dari galeri.
4. Kamera menampilkan grid, bingkai, indikator level, dan kualitas foto.
5. Referensi persegi (kartu/A4/custom) dicoba dideteksi otomatis dengan OpenCV.js.
6. Jika gagal, pengguna tap 4 sudut referensi secara manual.
7. Tap titik A–B pada sumbu sisi; hasil mm/cm muncul langsung.
8. Simpan; ulangi sisi yang disarankan sampai tiga sumbu lengkap.
9. Ringkasan menampilkan sketsa 3D, sumber tiap dimensi, estimasi akurasi.
10. Selesaikan, lalu cetak PDF / unduh JSON / CSV / foto beranotasi.

Aturan sumbu:

| Sisi             | Sumbu                    |
| ---------------- | ------------------------ |
| Depan / Belakang | Lebar (X) × Tinggi (Z)   |
| Kanan / Kiri     | Panjang (Y) × Tinggi (Z) |
| Atas / Bawah     | Lebar (X) × Panjang (Y)  |

Aturan kecukupan:

- P × L × T hanya lengkap jika ketiga sumbu tertutup.
- Dua sisi yang mengukur sumbu sama dirata-rata.
- Selisih > 3% memunculkan peringatan inkonsistensi.
- Dimensi yang belum bisa dihitung tidak ditebak.

### 2.2 Mode A — WebXR AR

1. Tombol **Ukur dengan AR** hanya muncul jika `navigator.xr.isSessionSupported('immersive-ar')` benar.
2. Sesi dimulai dari gesture pengguna dengan `requiredFeatures: ['hit-test', 'dom-overlay']`.
3. Crosshair di tengah; tap titik A lalu B untuk tiap sumbu.
4. Jarak 3D dihitung dari pose hit-test (meter → mm).
5. Hasil AR dapat digabung dengan foto referensi; sumbu yang sama dirata-rata.
6. Jika sesi gagal, tampil error + tombol **Pakai mode referensi**.

### 2.3 Offline

- Sesi baru bisa dibuat saat offline dan disimpan di store `localSessions`.
- Foto + blob + titik + nilai, hasil AR, dan status selesai masuk ke antrean IndexedDB.
- Saat online, antrean dikirim berurutan: **foto → AR → complete**.
- Sesi lokal disinkronkan lewat `syncLocalSession`: buat sesi server, unggah foto, complete bila perlu.
- Setelah antrean habis, detail sesi diambil ulang dari server.
- Banner menampilkan jumlah antrean, tombol **Sinkronkan**, dan **Hapus**.

### 2.4 Mode gelap & diagnostik

- Toggle mode gelap di halaman daftar/detail; preferensi disimpan lokal.
- Tombol **Cek Dukungan** memeriksa HTTPS, kamera, sensor, IndexedDB, service worker, dan `immersive-ar`; laporan bisa disalin untuk uji lapangan.

---

## 3. Perubahan backend

### 3.1 File baru

| File                                                                    | Isi                                                                                          |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `app/controllers/measurements_controller.ts`                            | CRUD sesi, unggah foto, simpan AR, selesaikan, reopen, export JSON/CSV, validasi kepemilikan |
| `app/models/measurement_session.ts`                                     | Model sesi + tipe `ArMeasurement`                                                            |
| `app/models/measurement_photo.ts`                                       | Model foto per sisi                                                                          |
| `app/services/measurement_rules.ts`                                     | Aturan kecukupan server-side; salinan logika klien untuk validasi ulang                      |
| `database/migrations/1795944000000_create_measurement_tables.ts`        | Tabel `measurement_sessions`, `measurement_photos`                                           |
| `database/migrations/1795945000000_add_ar_measurement_to_sessions.ts`   | Kolom `ar_measurement`                                                                       |
| `database/migrations/1795943000000_add_ai_purchase_item_measurement.ts` | Kolom `measurement` pada `ai_purchase_items` (integrasi pembelian AI)                        |

### 3.2 File diubah

| File                                         | Perubahan                                                                        |
| -------------------------------------------- | -------------------------------------------------------------------------------- |
| `start/routes.ts`                            | Route Inertia `/measure`, `/measure/:id`; route API sesi/foto/AR/complete/export |
| `app/controllers/ai_purchases_controller.ts` | Endpoint `saveItemMeasurement` untuk item pembelian AI                           |
| `app/validators/ai_purchase.ts`              | Validator `saveAiPurchaseItemMeasurementValidator`; method `manual`              |
| `app/models/ai_purchase_item.ts`             | Kolom JSON `measurement`                                                         |
| `app/services/supplier_purchase_service.ts`  | Finalisasi memakai dimensi hasil ukur lebih dulu daripada estimasi AI            |
| `types/model.type.ts`                        | Tipe `measurement` item AI                                                       |

### 3.3 Skema database

`measurement_sessions`

| Kolom                                | Tipe          | Keterangan                         |
| ------------------------------------ | ------------- | ---------------------------------- |
| `id`                                 | uuid          | primary                            |
| `user_id`                            | uuid          | pemilik, FK `users`, cascade       |
| `name`                               | varchar(160)  | nama objek                         |
| `mode`                               | varchar(20)   | `reference` / `webxr`              |
| `status`                             | varchar(20)   | `draft` / `completed`              |
| `unit`                               | varchar(4)    | `cm` / `mm`                        |
| `length_cm`, `width_cm`, `height_cm` | decimal(10,2) | hasil akhir                        |
| `accuracy_pct`                       | decimal(5,2)  | estimasi akurasi                   |
| `sufficiency`                        | jsonb         | sumber, warning, missing           |
| `ar_measurement`                     | jsonb         | P/L/T mm, metode, tracking, device |
| `notes`                              | text          | catatan                            |
| `completed_at`                       | timestamptz   | waktu selesai                      |
| `created_at`, `updated_at`           | timestamptz   | timestamp                          |

`measurement_photos`

| Kolom                                       | Tipe          | Keterangan                           |
| ------------------------------------------- | ------------- | ------------------------------------ |
| `id`                                        | uuid          | primary                              |
| `session_id`                                | uuid          | FK sesi, cascade                     |
| `side`                                      | varchar(10)   | depan/belakang/kanan/kiri/atas/bawah |
| `path`                                      | varchar(255)  | `uploads/measurements/...`           |
| `reference_type`                            | varchar(20)   | id1/a4/ruler30/custom                |
| `reference_width_mm`, `reference_height_mm` | decimal(8,2)  | ukuran referensi                     |
| `scale_px_per_mm`                           | decimal(12,6) | skala kalibrasi                      |
| `points`                                    | jsonb         | sudut referensi + garis A–B          |
| `values`                                    | jsonb         | nilai mm per sumbu                   |
| `method`                                    | varchar(20)   | reference/webxr/manual               |
| `accuracy_pct`                              | decimal(5,2)  | estimasi                             |
| `meta`                                      | jsonb         | kualitas foto, tilt, sumber          |
| `created_at`, `updated_at`                  | timestamptz   | timestamp                            |

Unique constraint: `(session_id, side)` — satu foto aktif per sisi.

### 3.4 API

Semua endpoint memakai session login dan hanya mengakses sesi milik user.

| Metode | Path                                        | Fungsi                                |
| ------ | ------------------------------------------- | ------------------------------------- |
| GET    | `/api/measure/sessions`                     | daftar sesi (pagination, `q`)         |
| GET    | `/api/measure/sessions/:id`                 | detail JSON (dipakai setelah sinkron) |
| POST   | `/api/measure/sessions`                     | buat sesi                             |
| PUT    | `/api/measure/sessions/:id`                 | ubah nama/catatan/satuan              |
| DELETE | `/api/measure/sessions/:id`                 | hapus sesi + file                     |
| POST   | `/api/measure/sessions/:id/photos`          | unggah/ubah foto satu sisi            |
| DELETE | `/api/measure/sessions/:id/photos/:photoId` | hapus foto sisi                       |
| POST   | `/api/measure/sessions/:id/ar`              | simpan hasil WebXR/ARCore             |
| DELETE | `/api/measure/sessions/:id/ar`              | hapus hasil AR                        |
| POST   | `/api/measure/sessions/:id/complete`        | validasi & selesaikan                 |
| POST   | `/api/measure/sessions/:id/reopen`          | buka kembali sebagai draf             |
| GET    | `/api/measure/sessions/:id/export.json`     | unduh JSON                            |
| GET    | `/api/measure/sessions/:id/export.csv`      | unduh CSV                             |

Rate limiting:

- 120 permintaan baca/menit dan 30 permintaan tulis/menit per user.
- 429 + `Retry-After`; header `X-RateLimit-*`.
- In-memory, satu proses; multi-instance perlu Redis.

Validasi server:

- Foto maksimal 15 MB, format JPG/PNG/WebP.
- Nilai hanya diterima untuk sumbu yang sesuai sisi.
- `complete` mengembalikan **422** jika sumbu belum lengkap.
- Sesi milik user lain menghasilkan **404**.

---

## 4. Perubahan frontend

### 4.1 Halaman

| File                              | Isi                                                   |
| --------------------------------- | ----------------------------------------------------- |
| `inertia/pages/measure/index.tsx` | Daftar sesi, filter, pencarian, buat sesi, onboarding |
| `inertia/pages/measure/show.tsx`  | Workspace sesi: enam sisi, ukur, ringkasan, ekspor    |

### 4.2 Komponen baru — `inertia/components/measure/`

| File                            | Fungsi                                                            |
| ------------------------------- | ----------------------------------------------------------------- |
| `measure_index_page.tsx`        | Hero, statistik, kartu sesi, filter, modal sesi baru              |
| `measure_session_page.tsx`      | Checklist sisi, ringkasan, ekspor, banner offline, AR             |
| `camera_capture_modal.tsx`      | Kamera live, grid, bingkai, level, kualitas, fallback galeri      |
| `measure_workspace_modal.tsx`   | Kalibrasi referensi, auto-deteksi, drag sudut, tap A–B, magnifier |
| `ar_measure_modal.tsx`          | Overlay WebXR, pemilihan sumbu, ambil titik A/B, simpan/queue     |
| `offline_session_workspace.tsx` | Sesi baru offline: foto, ukur, ringkasan, selesai, sinkron        |
| `device_check_modal.tsx`        | Diagnostik HTTPS/kamera/sensor/IndexedDB/PWA/WebXR                |
| `measure_theme.tsx`             | Provider mode gelap + toggle                                      |
| `use_level_sensor.ts`           | DeviceOrientation, izin iOS, kalibrasi level                      |
| `summary_3d.tsx`                | Sketsa kotak 3D P/L/T                                             |
| `annotate.ts`                   | Unduh foto beranotasi (garis + label)                             |
| `measure_onboarding.tsx`        | Panduan 3 langkah                                                 |
| `types.ts`                      | Tipe DTO sesi/foto, helper URL, konversi angka                    |

### 4.3 Modul murni — `inertia/lib/measure-core/`

| File                            | Fungsi                                                              |
| ------------------------------- | ------------------------------------------------------------------- |
| `types.ts`                      | Sisi, sumbu, hasil, direct measurement                              |
| `reference.ts`                  | Ukuran referensi, label, format satuan                              |
| `geometry.ts`                   | Jarak piksel, homography 8×8, kalibrasi rect/line, estimasi akurasi |
| `sufficiency.ts`                | Aturan kecukupan, rata-rata, inkonsistensi, saran sisi              |
| `quality.ts`                    | Brightness + variance of Laplacian (blur)                           |
| `detector.ts`                   | Jembatan ke Web Worker OpenCV, downscale, timeout                   |
| `index.ts`                      | Re-export                                                           |
| `__tests__/geometry.spec.ts`    | 13 test                                                             |
| `__tests__/sufficiency.spec.ts` | 16 test                                                             |

### 4.4 WebXR & offline

| File                          | Fungsi                                                                                |
| ----------------------------- | ------------------------------------------------------------------------------------- |
| `inertia/lib/xr/webxr.ts`     | Cek dukungan, sesi `immersive-ar`, hit-test, reticle/garis 3D, controller capture/end |
| `inertia/lib/offline/db.ts`   | IndexedDB `dsi-purchase-offline`, store `outbox`, queue/list/clear                    |
| `inertia/lib/offline/sync.ts` | Kirim antrean foto/AR/complete, event sinkronisasi                                    |

### 4.5 File diubah

| File                                                      | Perubahan                                                                        |
| --------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `inertia/components/layout/side_menu.tsx`                 | Menu **Pembelian → Ukur Objek** (`/measure`)                                     |
| `inertia/app.tsx`                                         | Registrasi service worker di production                                          |
| `inertia/css/app.css`                                     | Style measure page, kamera, workbench, AR overlay, banner offline, target sentuh |
| `inertia/components/purchase-ai/item-measurement.tsx`     | Panel ukur muncul untuk item pending; simpan ke endpoint measurement             |
| `inertia/components/purchase-ai/manual-measure-modal.tsx` | Input ukuran manual (file baru pada tahap integrasi AI)                          |
| `inertia/components/purchase-ai/add-purchase-item.tsx`    | `capture="environment"` pada input foto                                          |
| `inertia/components/auth.page/login.tsx`                  | Tombol unduh APK                                                                 |
| `inertia/helpers/native.ts`                               | Wrapper plugin `DsiMeasure`                                                      |
| `package.json`, `package-lock.json`                       | Script `test:unit`, dependency Vitest                                            |
| `tsconfig.json`                                           | Exclude `vitest.config.ts` dari build server                                     |

---

## 5. PWA & aset statis

| File                              | Ukuran | Keterangan                                                                      |
| --------------------------------- | ------ | ------------------------------------------------------------------------------- |
| `public/site.webmanifest`         | ±1 KB  | Nama, ikon, `start_url: /measure`, standalone                                   |
| `public/sw.js`                    | ±2 KB  | Cache `/assets/*`, `/vendor/*`, `/workers/*`, gambar, font; HTML tidak di-cache |
| `public/offline.html`             | ±2 KB  | Halaman info saat offline                                                       |
| `public/vendor/opencv.js`         | ±11 MB | OpenCV.js 4.x, lazy, di-cache service worker                                    |
| `public/workers/opencv-detect.js` | ±6 KB  | Deteksi kontur referensi di Web Worker                                          |

Catatan privasi: HTML/Inertia tidak di-cache karena memuat data sesi pengguna. Saat benar-benar offline dan halaman di-reload, pengguna melihat `offline.html`.

---

## 6. Android / APK

| File                                                                                        | Perubahan                                              |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `mobile/android/app/src/main/java/id/co/dermasembilan/purchase/measure/MeasureActivity.kt`  | Activity ARCore: reticle, bingkai, tap A–B, hasil live |
| `mobile/android/app/src/main/java/id/co/dermasembilan/purchase/measure/DsiMeasurePlugin.kt` | Bridge Capacitor: cek dukungan, mulai ukur, versi app  |
| `mobile/android/app/src/main/java/id/co/dermasembilan/purchase/MainActivity.java`           | Registrasi plugin + back handling                      |
| `mobile/capacitor.config.ts`                                                                | URL server via `CAPACITOR_SERVER_URL`, error page      |
| `inertia/helpers/native.ts`                                                                 | Pemanggilan plugin dari web                            |

APK sumopod: **versi 1.0.1, build 2**, ditandatangani dengan keystore internal. Perubahan web (OpenCV, offline, WebXR) tidak memerlukan rebuild APK kecuali mengubah native bridge.

Catatan: WebXR tidak berjalan di WebView Capacitor. Di APK, AR memakai Activity ARCore native; di browser Chrome Android yang mendukung, AR memakai WebXR.

---

## 7. Pengujian

### 7.1 Unit / feature

```bash
npm run typecheck
npm run test:unit
node ace test --files tests/unit/measurement_rules.spec.ts
```

Hasil terakhir:

- **Vitest: 29 test lulus** (satuan, homography, kecukupan, rata-rata/inkonsistensi, direct AR, kualitas foto).
- **Japa: 14 test lulus** (10 aturan ukur + 4 rate limiter).
- Typecheck lulus.
- ESLint file terkait bersih.

### 7.2 End-to-end yang sudah diverifikasi

| Skenario                       | Hasil                                                         |
| ------------------------------ | ------------------------------------------------------------- |
| Buat sesi + foto Depan + Kanan | Selesai `5 × 8 × 3 cm`; export JSON benar                     |
| Tanpa ARCore                   | Tombol AR tidak muncul; mode referensi tetap berjalan         |
| Kamera live                    | Fake device 3840×2160, capture 3000 px                        |
| Auto-deteksi kartu             | Rasio cocok 99,8%; sudut ±2 px dari aslinya                   |
| Auto-deteksi A4                | Rasio 0,7067 vs 0,7071                                        |
| Auto-deteksi gagal             | Fallback tap manual tetap bisa                                |
| Complete parsial               | Server menolak **422**, menyebut sumbu yang kurang            |
| Akses user lain                | **404**                                                       |
| WebXR simpan hasil             | `800 × 500 × 300 mm` → sesi `webxr`, export `80 × 50 × 30 cm` |
| WebXR gagal                    | Error + tombol **Pakai mode referensi** membuka kamera        |
| Offline foto                   | Antrean `{type:'photo', hasBlob:true}`, banner muncul         |
| Online kembali                 | Antrean tersinkron, banner hilang, server menerima foto       |
| Offline complete               | Status lokal selesai; server `completed` 80×50×30             |
| Offline AR                     | Antrean AR tersinkron, mode `webxr`                           |
| Daftar sesi offline            | Banner muncul; sesi baru dibuat lokal                         |
| Sesi baru offline              | Foto + ukur + simpan lokal, lalu sinkron ke server (1 foto)   |
| Mode gelap                     | Toggle aktif; kartu/panel mengikuti tema gelap                |
| Cek dukungan perangkat         | Status HTTPS/kamera/sensor/IndexedDB/PWA/WebXR tampil         |
| Rate limit                     | Permintaan baca ke-121 → **429**                              |

### 7.3 Belum diuji

- Sesi WebXR nyata di HP ARCore fisik (butuh Chrome Android + ARCore + HTTPS).
- Akurasi fisik di Redmi 15 / Infinix 9 (keduanya tanpa ARCore).
- Uji beban multi-user (rate limit sudah diuji fungsional).

---

## 8. Deployment

### 8.1 Sumopod

| Item           | Nilai                                          |
| -------------- | ---------------------------------------------- |
| URL            | `https://dsi-purchase.103-42-244-197.sslip.io` |
| Halaman        | `/measure`                                     |
| Source         | `/var/www/dsi-purchase`                        |
| Build          | `/var/www/dsi-purchase/build`                  |
| Upload         | `/var/lib/dsi-purchase/uploads`                |
| Service web    | `dsi-purchase-web`                             |
| Service worker | `dsi-purchase-worker`                          |
| Database       | `dsi_purchase` (PostgreSQL)                    |

Langkah deploy yang dipakai:

```bash
# sinkron file (contoh)
rsync -azR <file> sumopod:/var/www/dsi-purchase/

# build + migrasi + restart
ssh sumopod 'sudo -u dsi -H bash -lc "cd /var/www/dsi-purchase && npm run build"'
ssh sumopod 'cd /var/www/dsi-purchase/build && node ace.js migration:run --force'
ssh sumopod 'systemctl restart dsi-purchase-web dsi-purchase-worker'
```

Migrasi yang sudah dijalankan di sumopod:

- `1795943000000_add_ai_purchase_item_measurement`
- `1795944000000_create_measurement_tables`
- `1795945000000_add_ar_measurement_to_sessions`

### 8.2 Produksi

`https://purchase.immoderma.click` **tidak disentuh**. Kondisi terakhir:

- login **200**
- APK **404**
- `/api/app-version` **404**

### 8.3 Rollback

Jika perlu rollback fitur (hati-hati, data ukur hilang):

```bash
node ace migration:rollback --step=3
```

Jangan jalankan rollback di produksi tanpa backup. Tabel yang dibuat hanya untuk fitur ini; `ai_purchase_items.measurement` adalah kolom nullable yang dipakai integrasi AI.

---

## 9. Kompatibilitas & batasan

| Hal                     | Status                                                |
| ----------------------- | ----------------------------------------------------- |
| Chrome Android + ARCore | Mode B + Mode A WebXR (browser)                       |
| Redmi 15 / Infinix 9    | Mode B saja; AR tidak muncul                          |
| Safari iOS              | Mode B; WebXR tidak didukung                          |
| Desktop                 | Mode B via unggah foto                                |
| APK Capacitor           | Mode B di WebView; ARCore native untuk alur pembelian |
| Sesi baru offline       | Didukung; sinkron lewat store `localSessions`         |
| Reload saat offline     | Tidak memuat app (HTML tidak di-cache)                |
| Auto-deteksi            | Hanya referensi persegi; penggaris manual             |
| PDF                     | Dialog cetak browser, bukan library PDF               |
| Rate limiting           | 120 baca / 30 tulis per menit per user (in-memory)    |
| Dark mode               | Modul ukur: toggle + dark algorithm Ant Design        |

Threshold yang bisa diubah di kode:

| Parameter            | Default      | Lokasi                                            |
| -------------------- | ------------ | ------------------------------------------------- |
| Kemiringan kamera    | 2°           | `use_level_sensor(2)`                             |
| Toleransi antar sisi | 3%           | `computeSufficiency` / `computeSessionDimensions` |
| Blur                 | 70           | `quality.ts`                                      |
| Gelap/silau          | 45 / 242     | `quality.ts`                                      |
| Resolusi capture     | maks 3000 px | `camera_capture_modal.tsx`                        |
| Ukuran foto          | 15 MB        | controller                                        |

---

## 10. Checklist uji manual

1. Login → menu **Pembelian → Ukur Objek**.
2. Buat sesi baru, isi nama.
3. Foto **Depan** dengan kartu ATM di bidang yang sama.
4. Pastikan sudut referensi terisi otomatis; geser bila perlu.
5. Tap A–B untuk Lebar dan Tinggi; cek nilai cm.
6. Simpan.
7. Foto **Kanan**; ukur Panjang dan Tinggi.
8. Ringkasan harus lengkap; cek sumber dan estimasi akurasi.
9. Selesaikan; unduh JSON/CSV; cetak PDF.
10. Uji offline: buka sesi, putus internet, simpan satu sisi, cek banner; online-kan dan cek sinkron.
11. Uji AR hanya di Chrome Android + ARCore; jika tidak ada, pastikan tombol tidak muncul.
12. Cek `/measure` di HP 390 px: tidak ada overflow, target sentuh nyaman.

Membersihkan antrean offline saat uji:

```js
// DevTools Console di halaman measure
indexedDB.deleteDatabase('dsi-purchase-offline')
```

---

## 11. Daftar file baru (ringkas)

```
app/controllers/measurements_controller.ts
app/models/measurement_session.ts
app/models/measurement_photo.ts
app/services/measurement_rules.ts
database/migrations/1795943000000_add_ai_purchase_item_measurement.ts
database/migrations/1795944000000_create_measurement_tables.ts
database/migrations/1795945000000_add_ar_measurement_to_sessions.ts

inertia/pages/measure/index.tsx
inertia/pages/measure/show.tsx
inertia/components/measure/*.tsx
inertia/components/measure/*.ts
inertia/lib/measure-core/*.ts
inertia/lib/measure-core/__tests__/*.spec.ts
inertia/lib/xr/webxr.ts
inertia/lib/offline/db.ts
inertia/lib/offline/sync.ts
inertia/components/measure/offline_session_workspace.tsx
inertia/components/measure/device_check_modal.tsx
inertia/components/measure/measure_theme.tsx

public/site.webmanifest
public/sw.js
public/offline.html
public/vendor/opencv.js
public/workers/opencv-detect.js

tests/unit/measurement_rules.spec.ts
tests/unit/rate_limiter.spec.ts
vitest.config.ts
docs/MEASURE.md
docs/MEASURE_CHANGELOG.md
```

## 12. Daftar file diubah (ringkas)

```
start/routes.ts
start/kernel.ts
app/controllers/ai_purchases_controller.ts
app/validators/ai_purchase.ts
app/models/ai_purchase_item.ts
app/services/supplier_purchase_service.ts
app/services/rate_limiter.ts
app/middleware/measure_rate_limit_middleware.ts
types/model.type.ts

inertia/app.tsx
inertia/css/app.css
inertia/components/layout/side_menu.tsx
inertia/components/purchase-ai/item-measurement.tsx
inertia/components/purchase-ai/add-purchase-item.tsx
inertia/components/auth.page/login.tsx
inertia/helpers/native.ts

package.json
package-lock.json
tsconfig.json

mobile/capacitor.config.ts
mobile/android/app/build.gradle
mobile/android/app/src/main/java/id/co/dermasembilan/purchase/MainActivity.java
```

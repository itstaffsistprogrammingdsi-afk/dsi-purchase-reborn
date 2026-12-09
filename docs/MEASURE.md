# Ukur Objek — panduan teknis

> Riwayat perubahan dan inventaris file: [MEASURE_CHANGELOG.md](./MEASURE_CHANGELOG.md)

Fitur pengukuran dimensi objek dari foto, terintegrasi ke aplikasi DSI Purchase.
Implementasi memakai stack yang sudah berjalan di server: **AdonisJS 7 + Lucid/PostgreSQL + React 19 + Inertia + Ant Design + Vite**. Tidak ada backend Laravel/Vue terpisah karena autentikasi, penyimpanan, dan deployment sudah tersedia di aplikasi ini.

## 1. Arsitektur

```
inertia/lib/measure-core/        modul murni (tanpa React/DOM)
  types.ts                       tipe sisi, sumbu, hasil
  reference.ts                   ukuran referensi + format satuan
  reference-detect.ts            auto-deteksi 4 sudut via Web Worker
  geometry.ts                    homography, skala px/mm, jarak mm
  sufficiency.ts                 aturan kecukupan P/L/T + rata-rata/inkonsistensi
  quality.ts                     blur (varians Laplacian), gelap/silau
  __tests__/                     Vitest

inertia/components/measure/      UI
  measure_index_page.tsx         daftar & pembuatan sesi
  measure_session_page.tsx       wizard per sisi + ringkasan + ekspor
  camera_capture_modal.tsx       kamera getUserMedia / unggah, level, grid, kualitas
  measure_workspace_modal.tsx    kalibrasi 4 sudut / 2 ujung + tap A–B
  ar_measure_modal.tsx           overlay WebXR AR (Mode A)
  offline_session_workspace.tsx  sesi baru offline + simpan lokal
  device_check_modal.tsx         diagnostik WebXR/kamera/PWA
  measure_theme.tsx              mode gelap modul ukur
  use_level_sensor.ts            DeviceOrientation + izin iOS
  summary_3d.tsx                 sketsa kotak 3D
  annotate.ts                    unduh foto beranotasi
  measure_onboarding.tsx         panduan 3 langkah

app/models/measurement_*.ts      MeasurementSession, MeasurementPhoto
inertia/lib/xr/webxr.ts           sesi immersive-ar, hit-test, render reticle/garis
inertia/lib/offline/db.ts         antrean IndexedDB (foto/AR/complete)
inertia/lib/offline/sync.ts       pengiriman antrean + event sinkronisasi
public/workers/opencv-detect.js   kontur + approxPolyDP di Web Worker
public/vendor/opencv.js           OpenCV.js 4.x (±11 MB, dimuat lazy)
app/controllers/measurements_controller.ts
app/services/measurement_rules.ts  validasi ulang aturan di server
database/migrations/1795944000000_create_measurement_tables.ts
database/migrations/1795945000000_add_ar_measurement_to_sessions.ts
```

Frontend mengirim hasil ukur per sisi. Backend **tidak mempercayai** angka dari browser: nilai tiap sisi divalidasi terhadap sumbu yang boleh, lalu `computeSessionDimensions` dihitung ulang sebelum sesi diselesaikan.

## 2. Model data

`measurement_sessions`

| Kolom                                | Isi                                             |
| ------------------------------------ | ----------------------------------------------- |
| `user_id`                            | pemilik sesi (semua query difilter)             |
| `name`, `notes`, `unit`              | nama objek, catatan, `cm`/`mm`                  |
| `mode`, `status`                     | `reference`/`webxr`, `draft`/`completed`        |
| `length_cm`, `width_cm`, `height_cm` | hasil akhir (angka dihitung server)             |
| `accuracy_pct`                       | estimasi akurasi terbesar                       |
| `sufficiency`                        | salinan hasil aturan (sumber, warning, missing) |
| `completed_at`                       | waktu selesai                                   |

`measurement_photos` — satu baris per sisi (unik `session_id + side`):

| Kolom                                                         | Isi                                           |
| ------------------------------------------------------------- | --------------------------------------------- |
| `side`                                                        | `front/back/right/left/top/bottom`            |
| `path`                                                        | `uploads/measurements/<session>/<file>`       |
| `reference_type`, `reference_width_mm`, `reference_height_mm` | referensi                                     |
| `scale_px_per_mm`                                             | skala hasil kalibrasi                         |
| `points`                                                      | JSON sudut referensi + garis A–B              |
| `values`                                                      | JSON `{ width, height, length }` dalam **mm** |
| `accuracy_pct`, `method`, `meta`                              | estimasi, metode, kualitas foto               |

Aturan sumbu:

| Sisi             | Sumbu                    |
| ---------------- | ------------------------ |
| Depan / Belakang | Lebar (X) × Tinggi (Z)   |
| Kanan / Kiri     | Panjang (Y) × Tinggi (Z) |
| Atas / Bawah     | Lebar (X) × Panjang (Y)  |

P × L × T hanya lengkap jika ketiga sumbu tertutup, misalnya Depan + Kanan, Depan + Atas, atau Kanan + Atas. Dua sisi yang mengukur sumbu sama dirata-rata; selisih > 3% memunculkan peringatan.

## 3. API

Semua endpoint memakai session login dan hanya mengakses sesi milik user.

| Metode | Path                                        | Fungsi                                  |
| ------ | ------------------------------------------- | --------------------------------------- |
| GET    | `/api/measure/sessions`                     | daftar (pagination, `q`)                |
| POST   | `/api/measure/sessions`                     | buat sesi (idempoten dengan `clientId`) |
| PUT    | `/api/measure/sessions/:id`                 | ubah nama/catatan/satuan                |
| DELETE | `/api/measure/sessions/:id`                 | hapus sesi + file                       |
| POST   | `/api/measure/sessions/:id/photos`          | unggah/ubah foto satu sisi (multipart)  |
| DELETE | `/api/measure/sessions/:id/photos/:photoId` | hapus foto sisi                         |
| POST   | `/api/measure/sessions/:id/complete`        | validasi & selesaikan                   |
| POST   | `/api/measure/sessions/:id/reopen`          | buka kembali sebagai draf               |
| GET    | `/api/measure/sessions/:id/export.json`     | unduh JSON                              |
| GET    | `/api/measure/sessions/:id/export.csv`      | unduh CSV                               |

Foto maksimal 15 MB (JPG/PNG/WebP). File disimpan di `UPLOAD_PATH` dan disajikan lewat `/uploads/*`.

### Rate limiting

Endpoint `/api/measure/*` dibatasi per user dengan fixed window 60 detik:

| Jenis                   | Batas                |
| ----------------------- | -------------------- |
| Baca (GET)              | 120 permintaan/menit |
| Tulis (POST/PUT/DELETE) | 30 permintaan/menit  |

Respons 429 menyertakan `Retry-After`. Header `X-RateLimit-Limit`, `X-RateLimit-Remaining`, dan `X-RateLimit-Reset` dikirim di setiap respons. Implementasi in-memory (`app/services/rate_limiter.ts`) cocok untuk satu instance web; untuk multi-instance gunakan Redis.

## 4. Alur Mode B (referensi)

1. Buat sesi, isi nama objek.
2. Pilih sisi (Depan disarankan pertama).
3. Ambil foto dengan kamera atau unggah. Kamera menampilkan grid, bingkai, dan indikator level; tombol foto nonaktif saat kemiringan > 2° (jika sensor tersedia).
4. Kalibrasi:
   - Kartu/A4/custom: OpenCV.js mencoba mendeteksi 4 sudut otomatis (Canny → findContours → approxPolyDP → filter rasio sisi). Sudut yang ditemukan bisa digeser; jika gagal, tap manual 4 sudut (kiri atas → kanan atas → kanan bawah → kiri bawah).
   - Penggaris 30 cm: tap dua ujung skala.
5. Tap titik A lalu B untuk tiap sumbu sisi. Hasil mm muncul langsung.
6. Simpan. Ulangi sisi yang disarankan sampai tiga sumbu lengkap.
7. Selesaikan, lalu cetak PDF / unduh JSON/CSV/foto beranotasi.

### Perhitungan

- Empat sudut referensi → homography (DLT 8×8) dari piksel gambar ke bidang mm. Jarak A–B dihitung di bidang referensi sehingga perspektif terkoreksi.
- Dua ujung penggaris → skala linear `px/mm`, tanpa koreksi perspektif.
- Estimasi akurasi = fungsi ukuran referensi di layar (1,5 px asumsi error sudut) + penalti rasio sisi menyimpang.
- Validasi pasca-foto: rasio sisi referensi yang di-tap dibandingkan dengan rasio aslinya; > 3% memberi peringatan.
- Kualitas foto: brightness rata-rata dan variance of Laplacian pada gambar downsample 360 px.

### Threshold (bisa diubah)

| Parameter            | Default      | Lokasi                                              |
| -------------------- | ------------ | --------------------------------------------------- |
| Kemiringan kamera    | 2°           | `use_level_sensor(2)` di `camera_capture_modal.tsx` |
| Selisih antar sisi   | 3%           | `computeSufficiency(..., { tolerancePercent })`     |
| Blur                 | 70           | `quality.ts` (`blurThreshold`)                      |
| Gelap / silau        | 45 / 242     | `quality.ts`                                        |
| Resolusi foto kamera | maks 3000 px | `camera_capture_modal.tsx`                          |
| Ukuran unggahan      | 15 MB        | controller + validator file                         |

## 4b. Mode A — WebXR AR

1. Tombol **Ukur dengan AR** muncul hanya jika `navigator.xr.isSessionSupported('immersive-ar')` benar.
2. Sesi dimulai dari gesture pengguna dengan `requiredFeatures: ['hit-test', 'dom-overlay']`.
3. Crosshair di tengah layar; tap **Ambil titik A**, arahkan ke titik B, tap lagi. Jarak 3D dihitung dari pose hit-test (meter → mm).
4. Ulangi untuk Panjang, Lebar, Tinggi. Reticle 3D dan garis ukur digambar di layer WebGL transparan.
5. **Simpan hasil AR** mengirim P/L/T ke `POST /api/measure/sessions/:id/ar`; hasil digabung dengan foto referensi bila ada. Jika sumbu sama diukur dua metode, nilainya dirata-rata dan selisih > 3% diberi peringatan.
6. Jika sesi AR gagal (ARCore tidak ada, izin ditolak, WebView), tampil error + tombol **Pakai mode referensi**.

Catatan: `dom-overlay` dijadikan required agar kontrol UI pasti tampil di atas kamera. WebXR tidak tersedia di Safari iOS, desktop, atau WebView Capacitor; di APK gunakan Activity ARCore native atau mode referensi.

## 4c. Mode gelap

- Tombol bulan/matahari di halaman daftar dan detail.
- Preferensi disimpan di `localStorage` (`dsi.measure.theme`).
- `MeasureThemeProvider` memakai `ConfigProvider` Ant Design (dark algorithm) + CSS variable untuk kartu, panel, dan editor ukur.
- Lingkupnya modul ukur; shell aplikasi lain tetap mengikuti tema utama.

## 4d. Offline & antrean sinkronisasi

Sesi yang sudah terbuka tetap bisa diukur saat sinyal putus. Perubahan masuk ke antrean IndexedDB `dsi-purchase-offline`:

- sesi baru (store `localSessions`),
- foto + nilai + titik ukur + blob foto,
- hasil WebXR AR,
- status selesai,
- (arsitektur siap untuk hapus foto).

Saat `online`, `syncOutbox()` mengirim antrean berurutan (foto → AR → complete), lalu halaman mengambil ulang detail sesi dari `GET /api/measure/sessions/:id`. Banner menampilkan jumlah antrean dan tombol **Sinkronkan**; antrean yang gagal validasi (4xx) ditandai error dan bisa dihapus lewat **Hapus**.

Batas:

- **Sesi baru bisa dibuat offline**. Sesi lokal disimpan di store IndexedDB `localSessions`; setelah online, tombol **Sinkronkan** membuat sesi server, mengunggah foto, dan menyelesaikan sesi bila statusnya sudah selesai.
- HTML/Inertia tidak di-cache (alasan privasi), jadi reload halaman saat benar-benar offline akan menampilkan `offline.html`; jangan refresh selama pengukuran offline.
- Antrean tersimpan per browser/perangkat, tidak terenkripsi aplikasi (mengandalkan enkripsi OS). Menghapus data situs akan menghapus antrean.
- Jika pengguna menutup tab sebelum sinkron, antrean tetap ada dan dikirim saat halaman measure dibuka lagi dengan koneksi.
- Pembuatan sesi mengirim `clientId` (ID sesi lokal). Server mengembalikan sesi yang sama untuk `clientId` yang sama, sehingga retry tidak membuat sesi ganda.
- Setiap item antrean memiliki status `pending`, `sending`, `failed`, `blocked_auth`, atau `blocked_dependency`. Item `complete` tidak dikirim jika masih ada foto/AR yang gagal pada sesi tersebut.
- 401/419 menjeda antrean sampai pengguna login ulang; 5xx/429 diulang dengan backoff. Item gagal permanen harus diperbaiki atau dibuang lewat dialog **Antrean offline**.
- Sinkronisasi sesi lokal menyimpan `serverId` dan `uploadedSides` setelah setiap langkah, sehingga percobaan berikutnya melanjutkan dari foto yang belum terunggah.

## 5. Menjalankan & menguji

```bash
npm run dev                 # http://localhost:3333
npm run typecheck
npm run test:unit           # Vitest measure-core (29 test)
node ace test --files tests/unit/measurement_rules.spec.ts
```

Migrasi:

```bash
node ace migration:run
```

### HTTPS untuk kamera di HP

`localhost` dianggap secure context, tetapi HP di LAN harus HTTPS:

1. `mkcert -install && mkcert 192.168.x.x`
2. Pasang reverse proxy Nginx dengan sertifikat tersebut, atau
3. `cloudflared tunnel --url http://localhost:3333` untuk uji cepat.

WebXR `immersive-ar` **wajib HTTPS** dan hanya berjalan di Chrome Android yang mendukung ARCore. WebView Capacitor umumnya tidak mendukung WebXR; di APK gunakan kamera biasa / unggah foto.

Tombol **Cek Dukungan** di halaman daftar menampilkan status HTTPS, kamera, sensor, IndexedDB, service worker, dan `immersive-ar`, serta tombol salin laporan untuk uji lapangan.

## 6. Dukungan perangkat

| Perangkat                           | Mode B           | Mode A WebXR                                |
| ----------------------------------- | ---------------- | ------------------------------------------- |
| Chrome Android + ARCore             | Ya               | Ya (jika di browser, bukan WebView)         |
| Redmi 15 / Infinix 9 (tanpa ARCore) | Ya               | Tidak                                       |
| Safari iOS                          | Ya               | Tidak (Safari belum mendukung immersive-ar) |
| Desktop Chrome/Firefox              | Ya (unggah foto) | Tidak                                       |
| APK Capacitor                       | Ya               | Tidak (WebView)                             |

Untuk perangkat tanpa ARCore, Mode B adalah jalur utama. Tidak perlu memasang ARCore sideload.

## 7. PWA

- `public/site.webmanifest` + ikon 192/512; `start_url` di `/measure`.
- `public/sw.js` menyimpan aset statis (`/assets/*`, `/vendor/*`, `/workers/*`, gambar, font) dan `offline.html`.
- HTML/Inertia **tidak di-cache** karena memuat data sesi pengguna; saat offline pengguna melihat halaman info.
- Perubahan ukuran/foto/AR disimpan di IndexedDB dan disinkronkan otomatis saat online.

## 8. Asumsi & batasan

- Auto-deteksi OpenCV.js hanya untuk referensi persegi (kartu, A4, custom). Penggaris tetap 2 tap manual. Deteksi bergantung kontras; jika gagal, tap manual tetap tersedia.
- OpenCV.js (±11 MB) dimuat lazy di Web Worker saat deteksi pertama; setelah itu browser/service worker menyimpannya.
- Mode A WebXR sudah terpasang, tetapi belum diuji di perangkat ARCore fisik. Uji akhir perlu Chrome Android + ARCore; fallback ke mode referensi sudah diuji.
- Sesi baru offline sekarang didukung; menghapus sesi di server dan mengubah nama tetap memerlukan koneksi (sesi lokal bisa dihapus).
- Reload halaman saat offline tidak memuat aplikasi (HTML tidak di-cache); jangan refresh selama sesi offline.
- PDF dibuat lewat dialog cetak browser (“Simpan sebagai PDF”), bukan library PDF server.
- Akurasi bersifat estimasi. Referensi harus sebidang dengan objek; benda tebal perlu referensi sejajar sisi yang diukur.
- Satu foto per sisi; mengukur ulang sisi yang sama mengganti foto dan nilainya.
- Belum ada auto-deteksi kontur objek; titik A–B selalu manual agar pengguna bisa mengoreksi.

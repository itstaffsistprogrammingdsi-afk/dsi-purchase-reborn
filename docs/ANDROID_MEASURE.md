# Android APK + ARCore Measurement

## Tujuan

APK internal Android memuat aplikasi web DSI Purchase di WebView. Pengukuran kamera tersedia sebagai **activity native ARCore** yang dipanggil dari tombol web.

Yang **bukan** fitur ini:

- deteksi otomatis seluruh dimensi barang,
- pengukuran milimeter,
- pengganti meteran untuk CBM tanpa verifikasi.

Pengguna menandai dua titik per dimensi. Hasilnya bisa dikoreksi dan dibandingkan dengan estimasi AI.

## Alur pengguna

1. Buka **Input Pembelian via Foto (AI)**.
2. Tambahkan produk (6 foto).
3. Setelah AI selesai, panel **Dimensi** tampil di kartu produk.
4. Pilih:
   - **Ukur dengan Kamera** — hanya di APK, jika ARCore mendukung.
   - **Ukur di Foto + Penggaris** — semua perangkat/browser.
5. Angka masuk ke `editedResult.lengthCm/widthCm/heightCm` dan bisa dikoreksi lewat Review.
6. Sebelum finalisasi, bandingkan dengan estimasi AI.

## Plugin API

Nama plugin Capacitor: `DsiMeasure`.

```ts
DsiMeasure.isSupported(): Promise<{
  supported: boolean
  installed?: boolean
  reason?: string
  device?: string
}>

DsiMeasure.getAppVersion(): Promise<{ version: string; build: number }>

DsiMeasure.measure({ mode: 'box' }): Promise<{
  lengthCm: number
  widthCm: number
  heightCm: number
  accuracyCm: number
  method: 'arcore'
  measuredAt?: string
  device?: string
  arcoreVersion?: string
}>
```

Error yang mungkin:

- `CAMERA_PERMISSION_DENIED`
- `CANCELLED`
- pesan ARCore tidak tersedia / perlu install.

Di browser biasa plugin tidak ada; wrapper `inertia/helpers/native.ts` mengembalikan status tidak didukung dan UI memakai mode foto.

## Batas akurasi

- ARCore menggunakan plane/feature/depth hit-test, bukan sensor LiDAR seperti iPhone Pro.
- Akurasi bergantung pada:
  - dukungan Depth API,
  - tekstur permukaan,
  - pencahayaan,
  - jarak kamera,
  - kestabilan tracking,
  - ukuran objek.
- Barang kecil (< sekitar 30 cm) sering lebih akurat dengan foto + penggaris.
- Untuk CBM, gunakan ARCore hanya setelah uji lapangan dan jangan jadikan satu-satunya dasar tanpa konfirmasi.

## Rencana uji akurasi

Belum ada HP fisik yang terhubung ke mesin build (`adb devices` kosong). Karena itu hasil angka **belum dapat dilaporkan** dari sesi ini. Jangan mengisi tabel dengan angka rekaan.

Uji minimal 20 objek:

| Kelas ukuran | Contoh | Jumlah objek | Selisih rata-rata | Selisih maksimum | Layak CBM? |
|---|---|---:|---:|---:|---|
| Kecil (<15 cm) | kotak obat, tube | 7 | belum diuji | belum diuji | belum diputuskan |
| Sedang (15–40 cm) | dus produk | 7 | belum diuji | belum diuji | belum diputuskan |
| Besar (>40 cm) | karton/kemasan | 6 | belum diuji | belum diuji | belum diputuskan |

Protokol:

1. Ukur objek dengan meteran/penggaris sebagai acuan.
2. Ukur tiga kali dengan ARCore pada kondisi cahaya cukup.
3. Catat panjang, lebar, tinggi, selisih absolut, dan apakah tracking sempat hilang.
4. Ulangi di cahaya redup dan permukaan licin.
5. Tentukan batas ukuran untuk mengarahkan pengguna ke mode foto.

## Daftar perangkat

Belum ada perangkat fisik yang diuji pada sesi build ini. Perangkat harus dicek dengan:

```bash
adb devices
adb install -r mobile/dist/dsi-purchase-debug-lan.apk
```

Saat aplikasi dibuka, tombol AR hanya muncul jika `DsiMeasure.isSupported()` mengembalikan `supported=true`. HP tanpa ARCore tetap dapat memakai APK dan mode foto.

## Build

Lihat `mobile/README.md` dan `docs/DEPLOY_VPS.md`.

## Catatan keamanan

- APK release tidak mengizinkan HTTP cleartext.
- Debug APK boleh HTTP ke IP LAN; jangan didistribusikan sebagai rilis.
- Keystore release berada di luar repo.
- Jangan menaruh API key atau password di APK; APK hanya memuat URL server.

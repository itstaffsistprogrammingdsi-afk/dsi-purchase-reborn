# Master Barang Pembanding

Objek yang ukurannya diketahui, dipakai untuk kalibrasi foto sebelum mengukur produk.

## Lokasi

- Halaman: `/measure/references` → menu **Barang Pembanding**
- API: `/api/measure/references`

## Data

| Field                 | Keterangan                                |
| --------------------- | ----------------------------------------- |
| `name`                | Nama pembanding                           |
| `kind`                | `rect` (kartu/A4) atau `line` (penggaris) |
| `widthMm`, `heightMm` | Dimensi persegi                           |
| `lengthMm`            | Panjang garis                             |
| `thicknessMm`         | Tebal, opsional                           |
| `calibrationAxes`     | Sumbu yang boleh dipakai untuk kalibrasi  |
| `isFlat`              | Datar/kaku vs 3D                          |
| `isVerified`          | Hanya admin yang bisa menandai            |
| `isFavorite`          | Muncul di atas pada pemilihan             |
| `lastUsedAt`          | Diperbarui saat dipilih di layar ukur     |
| `isActive`            | Nonaktif = tidak muncul di pilihan        |

Preset awal:

- Kartu ATM/KTP ID-1 — 85,6 × 53,98 mm
- Kertas A4 — 297 × 210 mm
- Uang RMB 100 — 155 × 77 mm
- Uang RMB 50 — 150 × 70 mm
- Penggaris 30 cm — 300 mm (line)

## Aturan

- Pengguna bisa menambah pembanding kustom.
- Pembanding terverifikasi hanya boleh diubah/dihapus admin.
- Admin bisa menandai `isVerified` lewat switch di form.
- Pembanding favorit tampil paling atas di pemilihan.
- Saat dipilih di modal ukur, `lastUsedAt` diperbarui.
- ID preset lama (`id1`, `a4`, `ruler30`) dipetakan ke nama preset baru agar sesi lama tetap terbaca.

## Batasan

- Foto contoh pembanding belum diunggah lewat UI.
- Master di-cache di `localStorage`; saat offline, pilihan terakhir tetap tersedia.
- `calibrationAxes` disimpan, tetapi UI baru memakai sumbu utama (lebar/tinggi atau panjang).
- Verifikasi hanya membatasi edit/hapus; belum ada workflow approval terpisah.

# Pengukuran dan Metrik Pilot

## 1. Metode yang tersedia

| Metode             | Cara kerja                                                                               | Ukuran absolut?                                | Status                                                              |
| ------------------ | ---------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------- |
| `reference`        | Foto + objek referensi (KTP/ATM, A4, penggaris, custom), homography 4 sudut, skala px/mm | Ya, estimasi                                   | Terpasang; akurasi lapangan belum diuji                             |
| `webxr` / `arcore` | Hit-test WebXR / ARCore native                                                           | Ya, estimasi                                   | WebXR hanya Chrome Android + ARCore; belum diuji di perangkat fisik |
| `manual`           | Pengguna mengetik P/L/T                                                                  | Ya, tergantung alat ukur                       | Tersedia sebagai fallback                                           |
| `manual_photo`     | Nilai dari foto yang dikoreksi pengguna                                                  | Ya, jika referensi dikalibrasi                 | Dipakai quick capture                                               |
| `ai`               | Estimasi dari foto/label                                                                 | Tidak dapat diandalkan sebagai dimensi absolut | Hanya saran; wajib dikonfirmasi                                     |

Foto tanpa referensi **tidak** menghasilkan ukuran absolut. Karena itu input manual harus selalu tersedia dan tidak boleh dihapus dari alur.

## 2. Kondisi implementasi saat ini

- Modul ukur memakai `inertia/lib/measure-core/` (homography, skala, kecukupan sumbu) dan dihitung ulang di server (`app/services/measurement_rules.ts`).
- Sesi selesai hanya jika ketiga sumbu P/L/T terisi; dua sisi sudah cukup jika menutup ketiga sumbu.
- Label metode ada di `item-measurement.tsx`: `Estimasi AI`, `Diukur ARCore`, `Diukur di Foto`, `Input Manual`.
- Quick capture selalu menyimpan `method: 'manual_photo'`, meskipun pengukuran memakai referensi. Metadata referensi tetap tersimpan (`referenceType`, `scalePxPerMm`, `accuracyPct`), tetapi label UI tidak membedakan “foto + referensi” dari “foto + input manual”.
- Estimasi akurasi adalah heuristik, bukan jaminan. Dokumen teknis menyebut ±1–3% untuk benda datar; angka ini belum diverifikasi lapangan.
- AR belum layak menjadi syarat MVP: perangkat target non-ARCore (Redmi 15, Infinix 9) tidak mendukung, dan WebView APK umumnya tidak mendukung WebXR.

## 3. Kebutuhan dimensi per bentuk barang

Rekomendasi minimum input, agar pengguna tidak diminta mengambil sisi yang tidak relevan:

| Bentuk           | Input minimum       | Sisi foto                                | Catatan                                   |
| ---------------- | ------------------- | ---------------------------------------- | ----------------------------------------- |
| Pipih / lembaran | P × L               | 1 sisi (Depan atau Atas)                 | Tebal manual opsional                     |
| Kotak / balok    | P × L × T           | 2 sisi: Depan + Kanan, atau Depan + Atas | Sisi ketiga opsional untuk verifikasi     |
| Silinder         | Diameter × Tinggi   | 1 sisi + diameter manual                 | Foto untuk bukti, bukan skala utama       |
| Barang panjang   | Panjang + penampang | 1 sisi + panjang manual                  | Foto sering tidak muat seluruh objek      |
| Tidak beraturan  | P × L × T manual    | 1 foto referensi                         | Ukuran absolut dari alat ukur, bukan foto |

Aturan ini menggantikan keharusan “tiga sisi” untuk semua barang. Untuk kotak, dua sisi sudah memenuhi aturan server saat ini; untuk bentuk lain, input manual adalah jalur utama.

## 4. Status verifikasi yang disarankan

Jangan memakai kata “terverifikasi” untuk hasil estimasi. Gunakan label sumber dan tingkat kepercayaan:

| Label UI                          | Arti                          | Kapan dipakai                              |
| --------------------------------- | ----------------------------- | ------------------------------------------ |
| `Input manual`                    | Angka dari alat ukur pengguna | Tidak ada kalibrasi foto                   |
| `Foto + referensi · estimasi ±X%` | Foto terkalibrasi             | Referensi terdeteksi/ditandai, skala valid |
| `Foto tanpa referensi`            | Foto hanya bukti visual       | Tidak ada skala; angka harus manual        |
| `ARCore · estimasi ±X%`           | AR native                     | Hanya perangkat ARCore                     |
| `AI · perlu konfirmasi`           | Prediksi AI                   | Belum diukur/dikonfirmasi                  |

Status “cocok” hanya boleh muncul jika dua sumber independen berbeda ≤3% (aturan yang sudah ada di `sufficiency.ts`), dan itu pun tetap estimasi.

## 5. Baseline metrik

Baseline diambil dari database produksi pada 3 Desember 2026:

| Metrik                   | Baseline             | Sumber                      |
| ------------------------ | -------------------- | --------------------------- |
| Purchase dibuat          | 9                    | `supplier_purchases`        |
| Purchase difinalisasi    | 0                    | `supplier_purchases.status` |
| Item purchase            | 7, semua `succeeded` | `ai_purchase_items`         |
| Item quick capture (log) | 3 request `201`      | log Nginx                   |
| Sesi ukur tersimpan      | 0                    | `measurement_sessions`      |
| Sesi ukur dibuat (log)   | 3                    | log Nginx, 29 Nov           |
| Referensi ukur           | 5                    | `measurement_references`    |
| Pengguna                 | 6                    | `users`                     |

Belum ada durasi penyelesaian atau akurasi yang bisa dipakai sebagai baseline. Pengukuran pilot dimulai dari nol.

## 6. Metrik dan target usulan

| #   | Metrik                           | Definisi                                | Target pilot                                                            | Sumber                 |
| --- | -------------------------------- | --------------------------------------- | ----------------------------------------------------------------------- | ---------------------- |
| M1  | Integritas sinkronisasi          | Item antrean hilang atau ganda          | 0 pada uji gangguan; 100% item berakhir terkirim atau dibuang eksplisit | Test + telemetri klien |
| M2  | Latensi sinkronisasi             | Waktu dari online sampai antrean kosong | p95 ≤ 60 detik untuk ≤20 item                                           | Telemetri klien        |
| M3  | Waktu catat produk               | Dari buka quick capture sampai simpan   | Median ≤ 90 detik, p95 ≤ 3 menit                                        | Telemetri/observasi    |
| M4  | Waktu ukur kotak                 | 2 sisi + simpan                         | Median ≤ 3 menit, p95 ≤ 5 menit                                         | Telemetri/observasi    |
| M5  | Keberhasilan tugas tanpa bantuan | Pengguna menyelesaikan tanpa dipandu    | ≥ 90% setelah onboarding                                                | Observasi pilot        |
| M6  | Akurasi metode referensi         | Galat absolut vs caliper                | Median ≤ 2%, p95 ≤ 5% pada benda datar/kaku 20–60 cm                    | Uji lapangan           |
| M7  | Purchase selesai                 | Draft yang difinalisasi                 | ≥ 90% dalam siklus pilot                                                | Database               |
| M8  | Rework                           | Foto diulang / sesi dibuka ulang        | Foto ulang ≤ 20%; reopen ≤ 10%                                          | Database + telemetri   |

Target ini usulan; angka final perlu persetujuan pemilik proses setelah satu minggu baseline.

## 7. Protokol validasi akurasi

1. Siapkan 30 objek: 15 pipih/kaku, 10 kotak, 5 tidak beraturan.
2. Ukur dengan caliper/meteran sebagai kebenaran.
3. Tiga operator mengambil foto dengan referensi yang sama; setiap objek diukur minimal dua kali.
4. Catat P/L/T, metode, `accuracyPct`, dan kondisi (jarak, cahaya, kemiringan).
5. Hitung galat absolut per sisi: `|estimasi - caliper| / caliper × 100%`.
6. Laporkan median, p95, bias sistematis, dan kegagalan per bentuk.
7. Ulangi setelah perbaikan UX kalibrasi.

Kriteria lulus: median ≤2%, p95 ≤5%, tidak ada bias sistematis >2%. Jika gagal, pertahankan label estimasi dan jadikan input manual sebagai default untuk bentuk tersebut.

## 8. Celah instrumentasi

Saat ini tidak ada telemetri klien. Event `dsi-measure-sync` hanya dipakai di browser. Untuk mengukur M1–M2 dan M8, tambahkan event minimal tanpa foto/PII:

- `queue_enqueued`, `sync_started`, `sync_item_ok`, `sync_item_failed`, `sync_finished`;
- `client_id` (UUID), `item_type`, `attempt`, `duration_ms`, `error_code`, `queue_depth`;
- `capture_started`, `capture_saved`, `measure_saved`, `purchase_finalized`.

Simpan agregat di server dengan retensi terbatas, atau gunakan lembar observasi pilot jika penambahan endpoint belum disetujui.

Query baseline ada di [metrics.sql](metrics.sql).

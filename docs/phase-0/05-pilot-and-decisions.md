# Matriks Pilot dan Register Keputusan

## 1. Perangkat sasaran

| Perangkat                                | Peran                                   | Yang diuji                         | Catatan                       |
| ---------------------------------------- | --------------------------------------- | ---------------------------------- | ----------------------------- |
| Redmi 15 (Android, non-ARCore)           | Perangkat lapangan utama                | Kamera, izin, upload, offline, PWA | AR tidak tersedia             |
| Infinix 9 (Android, non-ARCore)          | Perangkat kelas bawah                   | Performa, memori, ukuran foto      | AR tidak tersedia             |
| Samsung SM-S921U (Android 16, Chrome)    | Perangkat pengguna yang terlihat di log | Alur umum, kamera, sesi            | Bukan acuan low-end           |
| Chrome Android + ARCore (model menyusul) | Uji AR opsional                         | WebXR hit-test, tracking, akurasi  | Bukan syarat MVP              |
| iPhone Safari                            | Uji kompatibilitas                      | Kamera, PWA, input                 | WebXR tidak didukung          |
| Desktop Chrome                           | Admin/review                            | Purchase, finalisasi, ekspor       | Bukan jalur lapangan          |
| APK Capacitor 1.0.1 build 2              | Distribusi internal                     | Kamera native, update APK          | WebView tidak mendukung WebXR |

Daftar ini berasal dari dokumentasi lokal dan log akses. Model pasti perangkat pilot perlu dikonfirmasi pemilik operasional.

## 2. Profil jaringan

| Profil                | Parameter                                           | Tujuan                    |
| --------------------- | --------------------------------------------------- | ------------------------- |
| Kantor                | Wi-Fi, latency rendah                               | Baseline fungsi           |
| Seluler Indonesia     | 4G/5G, latency sedang                               | Fungsi normal di lapangan |
| China / lintas negara | latency tinggi, packet loss, kemungkinan blokir API | Uji utama pilot           |
| Offline singkat       | 30 menit                                            | Antrean dasar             |
| Offline lama          | 2 jam                                               | Sesi kedaluwarsa          |
| Offline ekstrem       | 8 jam / restart perangkat                           | Ketahanan antrean         |
| Gangguan server       | 502/503, timeout, koneksi diputus di tengah respons | Idempotency dan retry     |
| Autentikasi           | 401 saat antrean berjalan                           | Pause, login, resume      |
| Payload               | 413 / batas 20 MB                                   | Perilaku multi-foto       |

Uji deterministik memakai Playwright route interception; uji perangkat nyata memakai hotspot dan mode pesawat.

## 3. Kasus uji pilot

| ID  | Skenario                                                 | Hasil yang diharapkan                                     | Gerbang     |
| --- | -------------------------------------------------------- | --------------------------------------------------------- | ----------- |
| T1  | Quick capture 1 foto saat offline, restart browser, sync | 1 item server, tidak ada duplikat, salinan lokal terhapus | Wajib       |
| T2  | Quick capture 10 foto mendekati batas 20 MB              | Berhasil atau error jelas; antrean tidak macet permanen   | Wajib       |
| T3  | Sesi ukur terbuka, 3 foto offline, sync                  | 3 foto tersimpan, tidak ada duplikat, sesi bisa selesai   | Wajib       |
| T4  | Sesi ukur baru saat offline, sync                        | Tepat 1 sesi server, semua foto terunggah                 | Wajib       |
| T5  | 401 di tengah antrean, login ulang                       | Antrean berhenti, login, lalu lanjut tanpa kehilangan     | Wajib       |
| T6  | 502/503 saat online                                      | Retry backoff, antrean tidak hilang                       | Wajib       |
| T7  | Dua tab mengirim antrean bersamaan                       | Tidak ada pengiriman ganda                                | Wajib       |
| T8  | Foto ditolak 4xx, lalu selesai                           | `complete` diblokir; error per item terlihat              | Wajib       |
| T9  | Reload saat offline                                      | Shell offline menampilkan antrean lokal                   | Jika Opsi B |
| T10 | Izin kamera ditolak                                      | Upload dari galeri tetap bisa; pesan jelas                | Wajib       |
| T11 | AR tidak didukung                                        | Tombol AR tidak muncul; alur referensi berjalan           | Wajib       |
| T12 | Storage penuh / kuota IndexedDB                          | Error jelas; data lama tidak hilang diam-diam             | Wajib       |
| T13 | Jam perangkat tidak akurat                               | Urutan antrean dan timestamp tetap wajar                  | Sebaiknya   |
| T14 | Update PWA saat antrean berisi                           | Antrean tetap ada; versi baru termuat                     | Wajib       |

## 4. Sampel pilot

| Item        | Target                                             |
| ----------- | -------------------------------------------------- |
| Pengguna    | 5 orang (2 operator gudang, 2 purchasing, 1 admin) |
| Purchase    | 20 draft                                           |
| Item produk | 100 SKU                                            |
| Sesi ukur   | 30 sesi (15 kotak, 10 pipih, 5 lainnya)            |
| Durasi      | 2 minggu                                           |
| Dukungan    | Satu kanal bantuan + lembar observasi              |

Pilot dihentikan sementara jika terjadi kehilangan data, duplikasi yang tidak bisa direkonsiliasi, atau kegagalan login berulang.

## 5. Register keputusan

| ID  | Keputusan                       | Rekomendasi                                                      | Alasan                                              | Pemilik               | Status   |
| --- | ------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------- | --------------------- | -------- |
| D1  | Batas offline pilot             | Opsi B: antrean + shell `/offline`; halaman ber-data online-only | Reload aman tanpa cache data sesi                   | Product + Engineering | Menunggu |
| D2  | Sisi minimum per bentuk         | Pipih 1, kotak 2, silinder 1 + diameter, irregular manual        | Mengurangi langkah yang tidak relevan               | Product               | Menunggu |
| D3  | AR syarat MVP                   | Tidak                                                            | Perangkat target non-ARCore; akurasi belum terbukti | Product               | Menunggu |
| D4  | Backup harian, retensi, offsite | 02:15 UTC, 14 hari, salinan terenkripsi offsite                  | Backup saat ini nol dan satu disk                   | Ops + Security        | Menunggu |
| D5  | Rollback rilis                  | Arsip per deploy + dump sebelum migrasi; expand/contract         | Server tanpa Git dan migrasi forward-only           | Ops + Engineering     | Menunggu |
| D6  | Target metrik                   | Lihat `03-measurement-and-metrics.md`                            | Baseline produksi masih nol                         | Product               | Menunggu |
| D7  | Package manager                 | `npm` saja; arsipkan `pnpm-lock.yaml`                            | Deploy memakai `npm ci`                             | Engineering           | Menunggu |
| D8  | Enkripsi antrean lokal          | Evaluasi untuk data sensitif; minimal kunci perangkat            | Antrean berisi foto dan harga supplier              | Security              | Menunggu |

Keputusan D1–D3 memblokir mulainya Fase 1. D4–D5 memblokir deploy produksi. D6–D8 dapat berjalan paralel dengan Fase 1.

## 6. Kriteria keluar Fase 0

- [x] Stack, repo, runtime, dan data produksi terdokumentasi.
- [x] Alur purchase, quick capture, dan measure dipetakan.
- [x] Titik gagal offline utama teridentifikasi.
- [x] Backup manual, restore, dan arsip rilis terverifikasi.
- [x] Matriks perangkat/jaringan dan kasus uji pilot tersedia.
- [ ] D1–D3 disetujui pemilik produk.
- [ ] D4–D5 disetujui ops/security.
- [ ] Model perangkat pilot dikonfirmasi.
- [ ] Target metrik disetujui.

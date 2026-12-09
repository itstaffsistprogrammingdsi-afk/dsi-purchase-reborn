# Fase 0 — Baseline & Kesiapan Operasional

**Status:** baseline teknis dan verifikasi operasional selesai. Keputusan produk/ops yang memerlukan sign-off tercantum di bawah.
**Tanggal:** 4 Desember 2026
**Lingkup:** hanya deployment purchase di sumopod (`/var/www/dsi-purchase`).
**Sifat:** audit baca-saja, ditambah backup/restore rehearsal dan pembuatan arsip rilis. Tidak ada perubahan kode aplikasi, konfigurasi layanan, atau database produksi.

## Keluaran

| Dokumen                                                        | Isi                                                                   |
| -------------------------------------------------------------- | --------------------------------------------------------------------- |
| [01-baseline.md](01-baseline.md)                               | Stack, kondisi repo, runtime produksi, data, hasil build/test/lint    |
| [02-flows-and-offline.md](02-flows-and-offline.md)             | Peta alur purchase/quick capture/measure, titik gagal, batas offline  |
| [03-measurement-and-metrics.md](03-measurement-and-metrics.md) | Metode ukur, status verifikasi, kebutuhan dimensi, metrik pilot       |
| [04-operations.md](04-operations.md)                           | Bukti backup/restore/rollback, prosedur, dan celah operasional        |
| [05-pilot-and-decisions.md](05-pilot-and-decisions.md)         | Matriks perangkat/jaringan, kasus uji pilot, register keputusan       |
| [06-phase-1-backlog.md](06-phase-1-backlog.md)                 | Pekerjaan Fase 1 yang sudah dipetakan ke file dan acceptance criteria |

## Ringkasan gerbang

| Gerbang                           | Status            | Bukti                                                                   |
| --------------------------------- | ----------------- | ----------------------------------------------------------------------- |
| Build produksi                    | LULUS             | `npm run build` selesai, 13,78 detik                                    |
| Typecheck                         | LULUS             | `npx tsc --noEmit` tanpa output                                         |
| Test otomatis                     | LULUS             | `node ace test` 39 lulus; `npx vitest run` 29 lulus                     |
| Lint                              | GAGAL             | 155 error, 35 warning; mayoritas file generated/vendor                  |
| Backup manual + restore           | LULUS             | Dump 175 KB, restore ke DB scratch, jumlah baris cocok                  |
| Arsip rilis + boot                | LULUS             | Arsip 30 MB, instance sementara melayani `/login` 200                   |
| Backup terjadwal                  | TERBUKA           | Tidak ada crontab/timer untuk `dsi-purchase`                            |
| Rollback in-place                 | SEBAGIAN          | Artefak terverifikasi; prosedur ganti direktori belum diuji di produksi |
| Metadata Git di server            | TERBUKA           | `/var/www/dsi-purchase` bukan repo Git                                  |
| Baseline perangkat/jaringan fisik | TERBUKA           | Belum ada uji perangkat atau jaringan China                             |
| Batas offline disepakati          | MENUNGGU SIGN-OFF | Rekomendasi di `02-flows-and-offline.md`                                |
| Metrik dan target disepakati      | MENUNGGU SIGN-OFF | Usulan di `03-measurement-and-metrics.md`                               |

## Keputusan yang menunggu sign-off

| ID  | Keputusan                          | Rekomendasi                                                                       | Pemilik               |
| --- | ---------------------------------- | --------------------------------------------------------------------------------- | --------------------- |
| D1  | Batas offline pilot                | Antrean offline + shell `/offline` dari cache; halaman ber-data tetap online-only | Product + Engineering |
| D2  | Sisi minimum per bentuk barang     | Pipih 1 sisi, kotak 2 sisi, silinder 1 sisi + diameter, irregular manual          | Product               |
| D3  | AR sebagai syarat MVP              | Tidak; AR tetap opsional dan di luar gerbang pilot                                | Product               |
| D4  | Backup terjadwal, retensi, offsite | Harian 02:15 UTC, retensi 14 hari, salinan terenkripsi di luar VPS                | Ops + Security        |
| D5  | Rollback rilis                     | Arsip rilis per deploy + dump DB sebelum migrasi; migrasi expand/contract         | Ops + Engineering     |
| D6  | Target metrik pilot                | Lihat `03-measurement-and-metrics.md`; angka final setelah 1 minggu baseline      | Product               |
| D7  | Package manager                    | Standarkan `npm` (deploy memakai `npm ci`); `pnpm-lock.yaml` diarsipkan           | Engineering           |
| D8  | Enkripsi antrean lokal             | Evaluasi enkripsi untuk data sensitif; minimal kunci perangkat                    | Security              |

## Bukti kunci

- Kode produksi identik dengan checkout lokal `f740805` (609 file dibandingkan, hanya APK di `public/downloads` yang berbeda).
- Backup dibuat pukul 17:44:42 UTC, 3 Desember 2026: `db-20261203-174442.dump.gz` (175 KB) dan `uploads-20261203-174442.tar.gz` (4,7 MB).
- Restore ke database scratch menghasilkan 6 user, 9 supplier purchase, 7 item AI, 5 referensi ukur, dan 73 migrasi — sama dengan sumber.
- Arsip rilis `app-f740805-20261203-174442.tar.gz` (30 MB) diekstrak dan dijalankan di port 3399; `/login` mengembalikan 200.
- Tidak ada crontab untuk root maupun user `dsi`; direktori `/var/backups/dsi-purchase` baru dibuat saat rehearsal ini.

## Catatan

Fase 0 tidak membuktikan perilaku di perangkat fisik, jaringan China, atau akurasi lapangan. Itu masuk Fase 3 dan memerlukan akses perangkat serta pengguna pilot.

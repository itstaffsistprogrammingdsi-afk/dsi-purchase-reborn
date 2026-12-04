# Baseline Teknis

**Tanggal:** 4 Desember 2026
**Sumber:** checkout lokal `/var/www/dsi-purchase-main` dan server `sumopod` (`103.42.244.197`).
**Metode:** pembacaan kode, perintah build/test lokal, dan perintah baca-saja melalui SSH. Backup/restore diuji pada `04-operations.md`.

## 1. Stack

| Komponen           | Versi                  | Bukti                                      |
| ------------------ | ---------------------- | ------------------------------------------ |
| AdonisJS           | 7.3.4                  | `package.json`                             |
| React              | 19.2.3                 | `package.json`                             |
| Inertia React      | 2.3.26                 | `package.json`                             |
| Ant Design         | 6.1.4                  | `package.json`                             |
| Vite               | 7.3.5                  | `package.json`                             |
| Lucid / PostgreSQL | 22.4.2 / 18.6          | `package.json`, `psql --version` di server |
| Node.js            | 24.22.0                | `node -v` di server                        |
| TypeScript         | 5.8.3                  | `package.json`                             |
| Test runner        | Japa 4.2, Vitest 3.2.7 | `package.json`                             |

Tidak ada framework atau backend kedua. Tidak ada Docker/Compose dan tidak ada workflow CI (`.github` tidak ada).

## 2. Repo dan deployment

| Item         | Lokal                                                                  | Server sumopod                         |
| ------------ | ---------------------------------------------------------------------- | -------------------------------------- |
| Lokasi       | `/var/www/dsi-purchase-main`                                           | `/var/www/dsi-purchase`                |
| Git          | repo aktif, branch `main`, HEAD `f740805`                              | **bukan repo Git**                     |
| Remote       | `git@github.com:itstaffsistprogrammingdsi-afk/dsi-purchase-reborn.git` | tidak ada                              |
| Working tree | bersih                                                                 | tidak berlaku                          |
| Build        | `build/` hasil build lokal                                             | `build/` tanggal 30 Nov 2026 23:46 UTC |
| APK          | tidak ada                                                              | `public/downloads/dsi-purchase.apk`    |

Perbandingan checksum 609 file di `app`, `inertia`, `config`, `start`, `database/migrations`, `public`, dan `deploy`: seluruhnya identik dengan HEAD lokal, kecuali file APK. Build produksi dibuat tepat pada waktu commit `f740805` (1 Des 2026 06:46 WIB).

Implikasi: rollback tidak bisa dilakukan dengan `git checkout` di server. Perlu arsip rilis atau deploy ulang dari checkout lokal.

## 3. Runtime produksi

| Item         | Nilai                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------- |
| Host         | `sumopod-b6047fea-...`, Ubuntu, kernel aktif                                             |
| CPU / RAM    | 4 vCPU / 3,8 GB                                                                          |
| Disk         | 38 GB, terpakai 59%, tersedia 15,5 GB                                                    |
| Load average | ±1,0                                                                                     |
| Service      | `dsi-purchase-web` aktif, `dsi-purchase-worker` aktif, `nginx` aktif, `postgresql` aktif |
| Node         | v24.22.0                                                                                 |
| Uptime       | 17 hari saat audit                                                                       |
| TLS          | berlaku sampai 27 Feb 2027                                                               |
| Alamat live  | `https://dsi-purchase.103-42-244-197.sslip.io`                                           |
| Session      | cookie, umur 2 jam                                                                       |
| Upload       | `/var/lib/dsi-purchase/uploads`                                                          |
| Worker       | berjalan sejak 30 Nov 2026, 0 restart                                                    |

RAM 3,8 GB berada di bawah rekomendasi dokumen deploy (8 GB) dan mendekati batas untuk VPS bersama. Server juga menjalankan aplikasi lain (`rumaara`, `mom`, `9router`), sehingga gangguan resource bukan isolasi purchase.

## 4. Data produksi

| Tabel                    | Jumlah                                        |
| ------------------------ | --------------------------------------------- |
| `users`                  | 6                                             |
| `supplier_purchases`     | 9, semuanya `draft`, `input_method=ai`        |
| `ai_purchase_items`      | 7, semuanya `succeeded`                       |
| `measurement_sessions`   | 0                                             |
| `measurement_photos`     | 0                                             |
| `measurement_references` | 5                                             |
| Migrasi terpasang        | 73, batch 6                                   |
| Ukuran database          | 14 MB                                         |
| Upload                   | 4,7 MB, 18 file (semua di `ai_purchase_item`) |

Rentang purchase: 29 Nov–1 Des 2026. Tidak ada purchase yang difinalisasi. Log Nginx 24 Nov–3 Des menunjukkan uji terbatas untuk quick capture dan sesi ukur; data ukur sudah dihapus, sehingga tidak ada baseline durasi atau akurasi dari produksi.

## 5. Verifikasi lokal

| Perintah           | Hasil                                            |
| ------------------ | ------------------------------------------------ |
| `npx tsc --noEmit` | lulus, tanpa output                              |
| `node ace test`    | 39 test lulus                                    |
| `npx vitest run`   | 29 test lulus (2 file, hanya `measure-core`)     |
| `npm run build`    | lulus, 13,78 detik; ada peringatan chunk >500 KB |
| `npm run lint`     | **gagal**: 155 error, 35 warning di 47 file      |

Rincian lint terbesar:

| File                                                                          | Error |
| ----------------------------------------------------------------------------- | ----: |
| `database/schema.ts`                                                          |    52 |
| `public/vendor/opencv.js`                                                     |    20 |
| `database/seeders/product_import_seeder.ts`                                   |    17 |
| `app/services/stock_bundle_service.ts`                                        |     8 |
| `database/migrations/1781800000000_create_purchase_refactor_and_ai_tables.ts` |     7 |
| `mobile/android/.../native-bridge.js` (2 salinan build)                       | 7 + 7 |

Lint belum bisa dipakai sebagai gerbang CI tanpa mengecualikan file generated/vendor dan membersihkan pelanggaran di source.

## 6. Temuan baseline

1. **Tidak ada backup terjadwal** untuk purchase; cron root dan `dsi` kosong. Backup manual baru dibuat saat rehearsal.
2. **Server tidak punya metadata Git**, sehingga rollback bergantung pada arsip rilis.
3. **Tidak ada CI** dan lint gagal, jadi kualitas saat ini bergantung pada typecheck dan test manual.
4. **Dua lockfile** (`package-lock.json` dan `pnpm-lock.yaml`) di-track. Deploy memakai `npm ci`, sedangkan pesan build Adonis menyarankan `pnpm i --prod`.
5. **Produksi memakai `node_modules` induk**, bukan `build/node_modules`: folder `build/node_modules` tidak ada, sehingga dependensi dev ikut tersedia saat runtime.
6. **Test offline tidak ada**; Vitest hanya mencakup modul `measure-core`.
7. **RAM di bawah rekomendasi** dan server dipakai bersama aplikasi lain.
8. **Data produksi belum menunjukkan penggunaan ukur yang tersimpan**; baseline metrik harus dimulai dari nol.

## 7. Yang belum diverifikasi

- Perilaku kamera, izin, PWA install, dan WebXR di perangkat fisik sasaran.
- Jaringan seluler China, latency, packet loss, dan pemblokiran domain/API.
- Akurasi lapangan terhadap alat ukur kalibrasi.
- Skenario sesi kedaluwarsa, restart perangkat, dan antrean offline di produksi.
- Rollback in-place penuh (ganti build + restore DB di server yang sama).

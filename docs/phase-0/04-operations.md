# Kesiapan Operasional: Backup, Restore, dan Rollback

**Lingkup:** hanya `dsi-purchase` di sumopod. Aplikasi lain di server yang sama tidak disentuh.
**Sifat:** rehearsal. Tidak ada service yang dihentikan dan tidak ada data produksi yang diubah.

## 1. Kondisi awal

| Item                                  | Kondisi   |
| ------------------------------------- | --------- |
| Crontab root                          | kosong    |
| Crontab user `dsi`                    | kosong    |
| Timer systemd untuk purchase          | tidak ada |
| Direktori `/var/backups/dsi-purchase` | tidak ada |
| Backup database/upload purchase       | tidak ada |
| Git di `/var/www/dsi-purchase`        | tidak ada |
| Build lama / arsip rilis              | tidak ada |

Aplikasi lain di server yang sama (`rumaara`, `mom`) memiliki backup sendiri. Artinya praktik backup sudah ada, tetapi belum diterapkan ke purchase.

## 2. Backup yang dibuat

Perintah mengikuti `deploy/backup/dsi-purchase-backup.sh`, dengan direktori backup sementara:

```bash
install -d -m 750 /var/backups/dsi-purchase
APP_ENV_FILE=/etc/dsi-purchase/app.env \
BACKUP_DIR=/var/backups/dsi-purchase \
RETENTION_DAYS=14 \
bash /var/www/dsi-purchase/deploy/backup/dsi-purchase-backup.sh
```

Hasil (stamp `20261203-174442`):

| File                                 | Ukuran |
| ------------------------------------ | -----: |
| `db-20261203-174442.dump.gz`         | 175 KB |
| `uploads-20261203-174442.tar.gz`     | 4,7 MB |
| `app-f740805-20261203-174442.tar.gz` |  30 MB |
| `SHA256SUMS-20261203-174442`         |  291 B |
| `RELEASE-20261203-174442.txt`        |  281 B |

Arsip rilis berisi `build/`, `package.json`, dan `package-lock.json` dari HEAD `f740805`; build server identik dengan checkout lokal.

## 3. Verifikasi backup

```bash
gzip -t db-20261203-174442.dump.gz
gzip -dc db-20261203-174442.dump.gz > /tmp/dsi-restore-check.dump
pg_restore -l /tmp/dsi-restore-check.dump | head
tar -tzf uploads-20261203-174442.tar.gz | wc -l
```

Hasil:

- gzip valid.
- Arsip database memiliki 453 TOC entry.
- Arsip upload berisi 24 entri file.
- Checksum tersimpan di `SHA256SUMS-20261203-174442`.

## 4. Uji restore

Restore dilakukan ke database scratch `dsi_purchase_restore_check`, bukan ke database produksi:

```bash
runuser -u postgres -- createdb -O dsi_purchase dsi_purchase_restore_check
set -a; . /etc/dsi-purchase/app.env; set +a
PGPASSWORD="$DB_PASSWORD" pg_restore -h "$DB_HOST" -p "$DB_PORT" \
  -U "$DB_USER" -d dsi_purchase_restore_check \
  --no-owner --no-privileges /tmp/dsi-restore-check.dump
```

Perbandingan jumlah baris:

| Tabel                    | Produksi | Hasil restore |
| ------------------------ | -------: | ------------: |
| `users`                  |        6 |             6 |
| `supplier_purchases`     |        9 |             9 |
| `ai_purchase_items`      |        7 |             7 |
| `measurement_references` |        5 |             5 |
| `adonis_schema`          |       73 |            73 |

Database scratch dihapus setelah uji. Restore dinyatakan berhasil.

## 5. Verifikasi arsip rilis

Arsip rilis diekstrak ke `/tmp`, `node_modules` produksi ditautkan sementara, lalu instance dijalankan di port 3399 dengan environment produksi:

```bash
PORT=3399 HOST=127.0.0.1 NODE_ENV=production node bin/server.js
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3399/login
```

Hasil: server menyala dan `/login` mengembalikan **200**. Instance sementara dihentikan dan direktori uji dihapus.

Ini membuktikan arsip dapat di-boot dengan dependensi saat ini. Ini belum membuktikan penggantian build in-place di produksi.

## 6. Prosedur rollback

### A. Rollback aplikasi tanpa perubahan skema

1. Catat stamp rilis yang dituju dan checksum-nya.
2. Backup kondisi saat ini (DB, upload, build) meskipun sedang rollback.
3. Hentikan `dsi-purchase-web` dan `dsi-purchase-worker`.
4. Pindahkan build aktif: `mv build build.failed-<stamp>`.
5. Ekstrak arsip rilis ke `build/`.
6. Pastikan dependensi sesuai (`build/node_modules` atau `node_modules` induk yang kompatibel).
7. Jalankan `systemctl start dsi-purchase-web dsi-purchase-worker`.
8. Cek `curl -I https://.../login`, login, buka purchase, buka measure, dan log worker.
9. Simpan `build.failed-<stamp>` sampai smoke test selesai.

### B. Rollback database

1. Hentikan web dan worker.
2. Backup database saat ini terlebih dahulu.
3. Buat database baru atau drop/recreate database lama.
4. Restore dump dengan `pg_restore --no-owner --no-privileges`.
5. Restore arsip upload dari stamp yang sama agar file dan baris DB konsisten.
6. Jalankan web/worker dan smoke test.

Catatan: migrasi Adonis bersifat forward-only. Rollback kode setelah migrasi yang mengubah skema dapat menyebabkan error. Untuk perubahan berikutnya, gunakan pola expand/contract atau restore database.

### C. Yang tidak boleh dilakukan

- Jangan mengubah `APP_KEY` saat rollback; session dan data terenkripsi bergantung padanya.
- Jangan restore upload tanpa database (atau sebaliknya) dari stamp berbeda.
- Jangan mengandalkan service worker untuk rollback aset; HTML tidak di-cache, tetapi aset lama bisa tersisa di cache browser.
- Jangan menghapus arsip rilis terakhir sebelum penggantinya terverifikasi.

## 7. Celah dan risiko

| #   | Celah                                              | Dampak                                                                        | Prioritas |
| --- | -------------------------------------------------- | ----------------------------------------------------------------------------- | --------- |
| O1  | Backup terjadwal belum terpasang                   | Backup hanya ada jika dijalankan manual                                       | P0        |
| O2  | Backup berada di disk yang sama dengan aplikasi    | Server/disk hilang = backup hilang                                            | P0        |
| O3  | Tidak ada enkripsi atau salinan offsite            | Data pembelian/supplier terekspos jika backup bocor                           | P1        |
| O4  | Tidak ada alert kegagalan backup                   | Kegagalan tidak terdeteksi                                                    | P1        |
| O5  | Tidak ada release directory/symlink                | Rollback manual, rawan salah direktori                                        | P1        |
| O6  | Produksi memakai `node_modules` induk (dev deps)   | Risiko dependensi dan ukuran; rollback bergantung pada node_modules yang sama | P1        |
| O7  | Tidak ada prosedur migrasi rollback                | Rollback kode bisa tidak kompatibel dengan skema                              | P1        |
| O8  | Backup script tidak memakai lock/checksum otomatis | Backup tumpang tindih atau korup tidak terdeteksi                             | P2        |

## 8. Rekomendasi operasional

1. **Pasang backup harian** pukul 02:15 UTC dengan retensi 14 hari, setelah D4 disetujui.
2. **Salin offsite** (minimal satu salinan terenkripsi di lokasi berbeda) dan uji restore bulanan.
3. **Tambahkan monitoring** umur backup, ukuran, dan exit code; kirim alert ke kanal ops.
4. **Buat release directory** per deploy dan symlink `current`, misalnya:
   `/var/www/dsi-purchase/releases/<stamp>/build` → `/var/www/dsi-purchase/current`.
5. **Simpan arsip rilis + dump DB** sebelum setiap deploy; jangan deploy tanpa rollback point.
6. **Standarkan dependensi produksi** (`npm ci --omit=dev` di direktori rilis) dan pastikan `node_modules` tidak diambil dari folder pengembangan.
7. **Latih rollback** satu kali di staging sebelum perubahan produksi pertama.

## 9. Gerbang

| Gerbang                    | Status |
| -------------------------- | ------ |
| Backup manual dapat dibuat | LULUS  |
| Backup dapat direstore     | LULUS  |
| Arsip rilis dapat di-boot  | LULUS  |
| Backup terjadwal           | BELUM  |
| Salinan offsite            | BELUM  |
| Rollback in-place diuji    | BELUM  |
| Release layout             | BELUM  |

**Kesimpulan:** titik rollback untuk kondisi saat ini sudah tersedia dan terverifikasi. Perubahan produksi berikutnya belum boleh dimulai sampai backup terjadwal, salinan offsite, dan prosedur rilis disetujui serta dipasang.

# Deploy DSI Purchase ke VPS (Android + APK internal)

Panduan ini mengasumsikan Ubuntu 24.04/26.04, domain `purchase.example.com`, dan aplikasi di `/var/www/dsi-purchase`.
Ganti nilai contoh sebelum dipakai. Jangan menyimpan password, `APP_KEY`, API key, atau keystore di repo.

## 1. Prasyarat VPS

- VPS 4 vCPU / 8 GB RAM (minimum 2 vCPU / 4 GB untuk pilot).
- Ubuntu, akses SSH, user dengan sudo.
- Domain/subdomain yang A record-nya sudah mengarah ke IP VPS.
- Port 22, 80, 443 dibuka; port 3333 **tidak** dibuka ke publik.

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx postgresql postgresql-contrib certbot python3-certbot-nginx \
  curl git ufw logrotate
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # harus v24.x
```

## 2. Database

```bash
sudo -u postgres psql
CREATE USER dsi_purchase WITH PASSWORD 'GANTI_PASSWORD_KUAT';
CREATE DATABASE dsi_purchase OWNER dsi_purchase;
\q
```

Batasi akses PostgreSQL ke localhost (default Ubuntu sudah begitu). Jangan membuka port 5432 ke publik.

## 3. User aplikasi dan direktori

```bash
sudo useradd --system --create-home --shell /bin/bash dsi
sudo mkdir -p /var/www/dsi-purchase /var/lib/dsi-purchase/uploads /var/log/dsi-purchase
sudo chown -R dsi:www-data /var/www/dsi-purchase /var/lib/dsi-purchase /var/log/dsi-purchase
sudo chmod 750 /var/lib/dsi-purchase /var/log/dsi-purchase
```

Upload path harus persisten: `/var/lib/dsi-purchase/uploads`.

## 4. Environment produksi

```bash
sudo mkdir -p /etc/dsi-purchase
sudo cp .env.production.example /etc/dsi-purchase/app.env
sudo chown root:dsi /etc/dsi-purchase/app.env
sudo chmod 640 /etc/dsi-purchase/app.env
sudo nano /etc/dsi-purchase/app.env
```

Isi minimal:

- `APP_KEY` — hasil `node ace generate:key` (jangan pakai nilai dev).
- `DB_*` — kredensial PostgreSQL.
- `UPLOAD_PATH=/var/lib/dsi-purchase/uploads`.
- `OPENAI_API_KEY` — untuk worker AI.
- `INTEGRATION_API_KEY` — acak panjang.
- `APP_VERSION`, `APP_BUILD`, `APP_MIN_VERSION`, `APP_APK_URL`, `APP_RELEASE_NOTES`.
- `NODE_ENV=production`, `HOST=127.0.0.1`, `PORT=3333`.

`APP_KEY` dapat dibuat dari checkout:

```bash
cd /var/www/dsi-purchase
node ace generate:key
```

Catat nilainya lalu masukkan ke `/etc/dsi-purchase/app.env`, jangan ke `.env` repo.

## 5. Build aplikasi

```bash
sudo -u dsi -H bash
cd /var/www/dsi-purchase
npm ci
npm run build
cd build
npm ci --omit=dev
node ace.js migration:run --force
exit
```

Build harus selesai tanpa error. `app/controllers` dan `database/migrations` ikut ke folder `build/` sesuai konfigurasi Adonis.

## 6. Nginx + HTTPS

```bash
sudo cp deploy/nginx/dsi-purchase.conf /etc/nginx/sites-available/dsi-purchase
sudo ln -s /etc/nginx/sites-available/dsi-purchase /etc/nginx/sites-enabled/dsi-purchase
sudo nano /etc/nginx/sites-available/dsi-purchase  # ganti domain
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d purchase.example.com
```

`client_max_body_size 70m` diperlukan untuk enam foto produk. Setelah certbot, cek HTTPS:

```bash
curl -I https://purchase.example.com/login
```

`trustProxy` sudah aktif saat `NODE_ENV=production`, sehingga cookie `Secure` dan `X-Forwarded-Proto` bekerja di belakang Nginx.

## 7. Systemd

```bash
sudo cp deploy/systemd/dsi-purchase-web.service /etc/systemd/system/
sudo cp deploy/systemd/dsi-purchase-worker.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now dsi-purchase-web dsi-purchase-worker
sudo systemctl status dsi-purchase-web dsi-purchase-worker
sudo journalctl -u dsi-purchase-web -f
```

Worker AI wajib berjalan agar antrean `purchase-ai:worker` diproses. Worker memakai entrypoint `bin/worker.js`. Worker akan berhenti jika `OPENAI_API_KEY` kosong.

## 8. Firewall

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

Jangan membuka 3333.

## 9. Backup dan log

```bash
sudo install -m 750 deploy/backup/dsi-purchase-backup.sh /usr/local/sbin/dsi-purchase-backup
sudo /usr/local/sbin/dsi-purchase-backup
sudo crontab -e
# 15 2 * * * /usr/local/sbin/dsi-purchase-backup >> /var/log/dsi-purchase/backup.log 2>&1
```

Pasang logrotate:

```bash
sudo cp deploy/logrotate/dsi-purchase /etc/logrotate.d/dsi-purchase
sudo logrotate -d /etc/logrotate.d/dsi-purchase
```

Uji restore backup ke database staging secara berkala. Backup yang tidak pernah direstore belum terbukti. Prosedur dan bukti rehearsal terakhir ada di [`phase-0/04-operations.md`](phase-0/04-operations.md).

Backup mencakup database dan upload, tetapi belum otomatis terpasang hanya dengan menyalin script. Pastikan baris cron benar-benar ada dan monitored; tanpa itu, backup tidak berjalan.

## 10. Versi APK

Endpoint publik:

```bash
curl https://purchase.example.com/api/app-version
```

Contoh respons:

```json
{
  "name": "DSI Purchase",
  "version": "1.0.0",
  "build": 1,
  "minSupportedVersion": "1.0.0",
  "apkUrl": "https://purchase.example.com/downloads/dsi-purchase-1.0.0.apk",
  "notes": "Rilis internal pertama."
}
```

Letakkan APK di direktori yang dilayani Nginx, misalnya `/var/www/dsi-purchase-downloads/`, dan tambahkan location Nginx terpisah jika perlu. Jangan menaruh APK di repo aplikasi.

## 11. Checklist setelah deploy

- [ ] `https://domain/login` terbuka dan login berhasil.
- [ ] Cookie session memiliki flag `Secure`, `HttpOnly`, `SameSite=Lax`.
- [ ] Upload 6 foto berhasil dari HP (bukan hanya laptop).
- [ ] Worker AI memproses antrean; cek `journalctl -u dsi-purchase-worker`.
- [ ] `/api/app-version` mengembalikan versi yang benar.
- [ ] Backup database + upload berjalan.
- [ ] Restart VPS lalu web dan worker otomatis hidup.
- [ ] APK internal menunjuk ke domain HTTPS, bukan IP LAN.

## 12. Rollback

Salinan aplikasi di server **tidak memiliki metadata Git**. Rollback dilakukan dari arsip rilis, bukan `git checkout` di server. Prosedur lengkap dan bukti boot arsip ada di [`phase-0/04-operations.md`](phase-0/04-operations.md).

- Sebelum deploy, buat arsip `build/`, `package.json`, `package-lock.json`, dump database, dan arsip upload; simpan checksum.
- Rollback web: hentikan `dsi-purchase-web` dan `dsi-purchase-worker`, pindahkan `build/` aktif, ekstrak arsip rilis, pastikan dependensi cocok, lalu start ulang.
- Rollback database: backup kondisi saat ini, restore dump dari stamp yang sama dengan upload, lalu smoke test. Migrasi bersifat forward-only; gunakan pola expand/contract atau restore database.
- Jangan mengubah `APP_KEY` saat rollback.
- Simpan rilis APK lama dan `versionCode` sebelumnya. Jangan menghapus keystore signing APK; tanpa keystore yang sama, update APK tidak bisa dipasang di atas versi lama.

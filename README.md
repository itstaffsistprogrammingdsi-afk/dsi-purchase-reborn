# DSI Purchase

Aplikasi internal pembelian, stok, dan pengukuran objek berbasis **AdonisJS 7 + React 19 + Inertia + Ant Design + PostgreSQL**.

## Fitur utama

- Pembelian via foto (AI) dan pembelian cepat.
- Manajemen stok, gudang, inbound/outbound, dan pembayaran.
- **Ukur Objek**:
  - pengukuran foto dengan referensi kartu ATM/KTP, A4, penggaris 30 cm, atau custom;
  - auto-deteksi sudut referensi dengan OpenCV.js;
  - koreksi perspektif (homography) dan aturan kecukupan P × L × T;
  - mode WebXR AR untuk Chrome Android + ARCore;
  - enam sisi foto, ringkasan 3D, anotasi, JSON/CSV, cetak PDF;
  - PWA, antrean offline IndexedDB, dan sinkronisasi otomatis;
  - mode gelap modul ukur.
- APK Android internal dengan pengukuran ARCore native.

## Menjalankan

```bash
cp .env.example .env
npm install
node ace migration:run
npm run dev
```

Buka `http://localhost:3333`.

Perintah penting:

```bash
npm run typecheck
npm run test:unit
node ace test --files tests/unit/measurement_rules.spec.ts
node ace test --files tests/unit/rate_limiter.spec.ts
```

Build produksi:

```bash
npm run build
```

Deployment sumopod, Nginx, systemd, dan worker ada di [`docs/DEPLOY_VPS.md`](docs/DEPLOY_VPS.md).

## Dokumentasi ukur objek

- Panduan teknis & arsitektur: [`docs/MEASURE.md`](docs/MEASURE.md)
- Riwayat perubahan & inventaris file: [`docs/MEASURE_CHANGELOG.md`](docs/MEASURE_CHANGELOG.md)
- Catatan Android/ARCore: [`docs/ANDROID_MEASURE.md`](docs/ANDROID_MEASURE.md)
- Catat Produk Cepat: [`docs/QUICK_CAPTURE.md`](docs/QUICK_CAPTURE.md)
- Master barang pembanding: [`docs/MEASURE_REFERENCES.md`](docs/MEASURE_REFERENCES.md)
- Baseline & kesiapan operasional (Fase 0): [`docs/phase-0/README.md`](docs/phase-0/README.md)

## Keamanan

- Jangan commit `.env`, keystore, APK, build, upload, atau kredensial.
- Endpoint ukur dibatasi 120 baca / 30 tulis per menit per user.
- Data sesi hanya dapat diakses pemiliknya.

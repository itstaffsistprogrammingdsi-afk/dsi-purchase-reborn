# Peta Alur dan Batas Offline

**Tujuan:** memetakan alur yang dipakai pilot, menandai titik gagal, dan menetapkan batas offline yang dapat diuji.

## 1. Alur utama

### A. Purchase AI (online)

```
Login
  → /purchase-ai (buat draft: supplier, invoice, keberangkatan)
  → unggah foto produk
  → worker AI menganalisis (OpenAI)
  → item succeeded / failed
  → review item, ukur, scan label, quick capture
  → finalisasi
  → supplier_purchases.status = finalized
  → produk + purchase detail dibuat
```

Status purchase: `draft` → `finalized`. Finalisasi menolak jika masih ada item non-`succeeded`, invoice supplier kosong, atau belum ada item. Item quick langsung `succeeded`.

Titik gagal: worker AI mati/API diblokir, foto gagal unggah, item `failed`, finalisasi ditolak karena data wajib belum lengkap.

### B. Quick capture (online/offline)

```
/purchase-ai/:id/quick
  → foto (kamera/galeri) + ukur referensi
  → form nama/kategori/qty/harga/dimensi
  → Simpan
      ├─ online sukses → POST /items/quick (clientId) → item server
      ├─ offline / network error → IndexedDB quickItems → badge "Lokal"
      └─ 4xx → error ditampilkan, tidak masuk antrean
  → saat online: syncQuickItems()
      → POST dengan clientId yang sama
      → server dedupe berdasarkan id item
      → hapus salinan lokal
```

Ini alur offline yang paling matang: ada `clientId`, dedupe server, dan pesan UI yang jujur (`Produk tersimpan` hanya setelah respons server; offline memakai peringatan “disimpan di HP”).

### C. Measure — sesi online

```
/measure → buat sesi
  → pilih sisi → foto → kalibrasi referensi (OpenCV / 4 tap manual)
  → tap A–B → nilai mm
  → simpan foto (POST /photos)
  → ulangi sisi lain
  → Selesai (POST /complete)
      → server menghitung ulang P/L/T
      → wajib ketiga sumbu terisi
  → ekspor JSON/CSV/PDF
```

Satu foto per sisi. Mengukur ulang sisi yang sama mengganti foto dan nilai. Sisi minimum untuk lengkap: dua sisi yang menutup tiga sumbu (Depan+Kanan, Depan+Atas, atau Kanan+Atas).

### D. Measure — sesi sudah terbuka, lalu offline

```
foto + nilai + titik + blob
  → IndexedDB outbox (type: photo / ar / complete)
  → banner antrean + tombol Sinkronkan
  → online: syncOutbox() berurutan
  → setelah semua terkirim: GET ulang detail sesi
```

### E. Measure — sesi baru saat offline

```
localSessions (IndexedDB)
  → foto + ukur + selesai disimpan lokal
  → Sinkronkan:
      → POST /measure/sessions (buat serverId)
      → unggah semua foto
      → POST /complete bila status completed
      → hapus sesi lokal
```

## 2. Titik gagal yang ditemukan

| #   | Skenario                                           | Perilaku saat ini                                          | Dampak                                                                                                                       | Bukti                                                                                         |
| --- | -------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| F1  | Respons hilang setelah server menyimpan foto/AR    | Item tetap di antrean, dikirim ulang                       | Unggah berulang dan file lama diganti; tidak ada idempotensi eksplisit. Sesi baru bisa ganda.                                | `inertia/lib/offline/sync.ts:79-104`; `measurements_controller.ts:199-244` (upsert per sisi)  |
| F2  | Unggah sesi lokal gagal di foto ke-3               | Percobaan berikutnya mengunggah semua foto dari awal       | Foto 1–2 diganti, bukan diduplikasi; waktu/kuota terbuang. Sesi bisa ganda jika `serverId` gagal disimpan.                   | `sync.ts:123-158`                                                                             |
| F3  | Sesi server dibuat, lalu penyimpanan lokal gagal   | Percobaan berikutnya membuat sesi server baru              | Sesi ganda                                                                                                                   | `sync.ts:124-134`                                                                             |
| F4  | Cookie sesi 2 jam kedaluwarsa saat antrean offline | 401 dianggap kegagalan permanen; item ditandai gagal       | Antrean berhenti, pengguna tidak diarahkan login, tidak resume otomatis                                                      | `config/session.ts:19`; `inertia/lib/offline/db.ts:162-167`                                   |
| F5  | API 502/503 saat perangkat “online”                | Item dilewati/ditandai gagal; tidak ada retry terjadwal    | Antrean diam sampai reload atau event online berikutnya                                                                      | `sync.ts:48-65`; trigger hanya di `measure_session_page.tsx:172-194`                          |
| F6  | Dua tab dibuka                                     | Guard `running` hanya per tab                              | Dua tab dapat mengirim antrean yang sama                                                                                     | `sync.ts:24-32`                                                                               |
| F7  | Foto ditolak 4xx, lalu ada item `complete`         | Loop lanjut ke item berikutnya                             | Jika foto yang gagal redundan, sesi selesai tanpa foto itu; jika sumbu belum lengkap, `complete` gagal 422 dan antrean tetap | `sync.ts:53-64`; `measurements_controller.ts:328-353`                                         |
| F8  | Reload halaman saat offline                        | Service worker tidak menyimpan HTML; tampil `offline.html` | Pekerjaan tidak bisa dilanjutkan setelah reload                                                                              | `public/sw.js:40-43`; `docs/MEASURE.md:178`                                                   |
| F9  | Quick capture 10 foto besar                        | Total multipart bisa melebihi batas 20 MB                  | 413, item masuk status gagal permanen                                                                                        | `config/bodyparser.ts:52`; `quick-capture-page.tsx:365`; `nginx` 70 MB                        |
| F10 | Metode ukur quick capture                          | Selalu ditulis `manual_photo`                              | Referensi vs input manual tidak terbedakan di label                                                                          | `quick-capture-page.tsx:311-333`; `inertia/components/purchase-ai/item-measurement.tsx:27-32` |
| F11 | Data situs dibersihkan / storage penuh             | Antrean hilang atau penyimpanan gagal                      | Kehilangan data offline                                                                                                      | `docs/MEASURE.md:179`; `db.ts` tidak menangani kuota                                          |
| F12 | Antrean berisi data sensitif                       | Tidak ada enkripsi aplikasi                                | Data terbaca jika perangkat diakses                                                                                          | `docs/MEASURE.md:179`                                                                         |

## 3. Pilihan batas offline

### Opsi A — Batas saat ini

Offline hanya selama halaman/sesi masih terbuka. Reload saat offline menampilkan halaman info. Tidak ada perubahan arsitektur.

- Kelebihan: paling murah, tidak menyentuh privasi cache.
- Kekurangan: rapuh di lapangan; satu reload atau tab tertutup menghentikan pekerjaan.
- Cocok hanya jika pilot sangat pendek dan pengguna disiplin.

### Opsi B — Shell offline khusus (rekomendasi)

Tambahkan route statis `/offline` yang di-cache service worker. Halaman ini tidak memuat data sesi dari server; setelah hydrate, ia membaca `localSessions` dan `quickItems` dari IndexedDB dan menampilkan:

- daftar pekerjaan lokal,
- status antrean,
- tombol sinkronkan saat online,
- petunjuk bahwa halaman ber-data tetap memerlukan koneksi.

Halaman Inertia ber-data tetap **tidak** di-cache, sehingga keputusan privasi saat ini tidak dilanggar.

- Kelebihan: reload aman, pekerjaan bisa dilanjutkan, tidak menambah permukaan kebocoran data.
- Kekurangan: perlu route + komponen baru, cache shell, dan test service worker.
- Perkiraan: 3–5 hari engineering + QA.

### Opsi C — Offline-first penuh

Cache semua halaman dan jadikan IndexedDB sumber kebenaran untuk purchase dan measure.

- Kelebihan: pengalaman terbaik saat jaringan buruk.
- Kekurangan: perubahan arsitektur besar, risiko data basi/konflik, dan beban QA tinggi. Tidak disarankan untuk pilot 5–8 minggu.

**Rekomendasi:** Opsi B. Jika tidak disetujui, pilot memakai Opsi A dengan instruksi eksplisit “jangan refresh saat mengukur” dan pemantauan manual.

## 4. Acceptance criteria Fase 1

1. Putus jaringan setelah server menyimpan respons: tidak ada foto/AR ganda (idempotency key + unique constraint).
2. 401 di tengah antrean: antrean berhenti, pengguna diarahkan login, lalu antrean melanjutkan tanpa kehilangan atau duplikasi.
3. Tutup tab/restart browser: antrean tetap ada dan melanjutkan dengan benar.
4. Dua tab: tidak ada pengiriman ganda (Web Lock/BroadcastChannel).
5. 4xx pada foto: item `complete` tidak dikirim; error terlihat per item dengan pilihan retry/discard.
6. API 5xx saat online: retry dengan backoff, bukan diam sampai reload.
7. Reload saat offline: route `/offline` menampilkan pekerjaan lokal (jika Opsi B disetujui).
8. Semua skenario di atas memiliki test otomatis (fake-indexeddb dan/atau Playwright).

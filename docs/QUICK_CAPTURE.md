# Catat Produk Cepat

Alur pendataan produk di dalam purchase yang sudah ada, tanpa menunggu AI.
Tujuan: foto → ukur referensi → cek/simpan → produk berikutnya.

## Alur

1. Dari halaman purchase, klik **Catat Cepat**.
2. **Produk Baru** → kamera/galeri.
3. Pilih referensi (kartu ATM/KTP, A4, penggaris, custom) dan ukur A–B.
4. Cek nama, kode/SKU, kategori, qty, harga RMB, dan dimensi.
5. **Simpan & Produk Berikutnya** atau **Simpan & Selesai**.

## Yang sudah ada

- Route Inertia: `/purchase-ai/:id/quick`
- API: `POST /api/purchase-ai/:id/items/quick`
- Tanpa antrean AI; item langsung `succeeded` dan bisa masuk finalisasi purchase.
- Foto utama disimpan sebagai `front_image_id`.
- Dimensi dan metadata ukur disimpan di `measurement`:
  - cm, estimasi akurasi, skala px/mm, jenis referensi, titik garis, sudut referensi.
- Kode/SKU opsional; jika kosong, finalisasi memakai kode produk otomatis.
- Pemilihan kategori wajib agar finalisasi purchase tetap konsisten.

## Batasan tahap ini

- Baru **satu foto** per produk (foto utama). Multi-foto 10 + label belum.
- Belum ada master pembanding CRUD; masih preset di `measure-core/reference.ts`.
- Belum ada antrean offline untuk item quick; penyimpanan masih langsung server.
- Belum ada export Excel survey.
- Diameter, MOQ, dan catatan per produk belum masuk form.
- Tombol AI lama masih ada dan tidak dihapus; alur AI tetap tersedia untuk pembanding.

## Test manual

1. Buka purchase draft → **Catat Cepat**.
2. Foto produk + referensi; ukur lebar/tinggi.
3. Isi nama + kategori; simpan.
4. Pastikan item muncul di daftar dan status `succeeded`.
5. Ulangi dengan **Simpan & Produk Berikutnya**.
6. Finalisasi purchase; produk dibuat dari data quick (bukan AI).

## Catatan teknis

- `quickStoreItem` membangun `aiResult`/`editedResult` dengan `entryMode: 'quick'`.
- `SupplierPurchaseService.finalize` menerima quick item dengan minimal satu foto dan tidak mewajibkan foto side.
- Foto quick tetap memakai tabel `images` lewat `ImageService`.
- `measurement` memakai `measure-core` (homography 4 sudut, auto-deteksi OpenCV, magnifier).

# Catat Produk Cepat

Alur pendataan produk di dalam purchase yang sudah ada, tanpa menunggu AI.
Tujuan: foto → ukur referensi → cek/simpan → produk berikutnya.

## Alur

1. Dari halaman purchase, klik **Catat Cepat**.
2. **Produk Baru** → kamera/galeri.
3. Pilih referensi (kartu ATM/KTP, A4, penggaris, custom) dan ukur A–B.
4. Di layar Cek & Simpan, tambah hingga 10 foto (label/detail/utama), atur foto utama, isi nama/kode/kategori/qty/harga RMB/dimensi.
5. **Simpan & Produk Berikutnya** atau **Simpan & Selesai**.

## Yang sudah ada

- Route Inertia: `/purchase-ai/:id/quick`
- API: `POST /api/purchase-ai/:id/items/quick`
- Tanpa antrean AI; item langsung `succeeded` dan bisa masuk finalisasi purchase.
- Hingga **10 foto** per produk dalam satu simpanan.
- Tipe foto: `measure` (wajib, foto yang diukur), `main`, `label`, `detail`, `other`.
- Foto pertama menjadi `front_image_id`; foto bisa ditandai utama.
- Semua foto disimpan di tabel `images` generik dengan `photo_type`, `sort_order`, `is_primary`.
- Dimensi dan metadata ukur disimpan di `measurement`:
  - cm, estimasi akurasi, skala px/mm, jenis referensi, titik garis, sudut referensi.
- Kode/SKU opsional; jika kosong, finalisasi memakai kode produk otomatis.
- Kategori **opsional**; finalisasi tetap bisa membuat produk tanpa kategori.

## Scan Label (opsional)

- Tombol **Scan Label** di layar Cek & Simpan.
- Foto label dikirim ke endpoint AI vision:
  `POST /api/purchase-ai/:id/scan-label`
- AI membaca teks Mandarin/Inggris: nama, kode, ukuran (cm), harga RMB, MOQ, catatan.
- Hasil mengisi field dan selalu bisa diedit.
- Foto label ikut masuk galeri sebagai tipe `label`.
- Jika AI mati/diblokir/offline, muncul peringatan dan alur manual tetap jalan.
- Scan hanya aktif saat online.

## Export Excel

- Tombol **Excel** tersedia di kartu produk purchase.
- Endpoint: `GET /api/purchase-ai/:id/excel`
- Kolom: nama, kode/SKU, kategori, qty, MOQ, harga, subtotal, P/L/T, diameter, metode/sumber dimensi, pembanding, skala px/mm, akurasi, mode input, status, jumlah foto, link foto, catatan.
- File `.xlsx` dihasilkan server memakai SheetJS.

## Finalisasi

Finalisasi purchase sudah diuji end-to-end dengan produk quick:

- item quick `status=succeeded`,
- foto dipindahkan ke produk,
- dimensi produk terisi 20 × 10 × 5 cm,
- purchase menjadi `finalized`,
- satu purchase detail dibuat.

## Batasan tahap ini

- Multi-foto maksimal 10 sudah tersedia; tambah foto dilakukan dari layar Cek & Simpan.
- Foto tambahan belum bisa diukur ulang; hanya foto pertama (measure) yang dipakai untuk pengukuran.
- Urutan foto mengikuti urutan tambah; tombol geser urutan belum ada.
- Belum ada master pembanding CRUD; masih preset di `measure-core/reference.ts`.
- Produk quick yang disimpan saat offline masuk antrean IndexedDB `quickItems`.
- Sinkronisasi memakai `clientId` UUID sehingga retry tidak membuat duplikat.
- Master pembanding di-cache di `localStorage` agar pilihan tetap ada saat offline.
- Belum ada export Excel survey.
- Diameter, MOQ, dan catatan per produk belum masuk form.
- Tombol AI lama masih ada dan tidak dihapus; alur AI tetap tersedia untuk pembanding.

## Performa daftar

- Halaman quick memuat **30 produk pertama**, lalu tombol **Muat produk berikutnya**.
- Endpoint: `GET /api/purchase-ai/:id/items?page=1&limit=30`.
- Tujuan: sesi 1000 SKU tidak merender seluruh kartu sekaligus.
- Halaman purchase utama juga memakai pagination yang sama (30 item + Muat berikutnya); header purchase dan statistik dimuat terpisah dari daftar item.

## Offline

1. Simpan produk saat sinyal putus.
2. Produk muncul dengan badge **Lokal** dan banner antrean.
3. Saat online, antrean dikirim otomatis atau lewat tombol **Sinkronkan**.
4. Server memakai `clientId` yang sama; request ulang tidak membuat produk kedua.
5. Setelah sinkron, produk server muncul dan salinan lokal dihapus.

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
- Endpoint quick menerima multipart `photos` (array), `photoTypes` (JSON array), `primaryIndex`.
- Migrasi `1795946000000_add_photo_type_to_images` menambah `photo_type` pada tabel `images`.

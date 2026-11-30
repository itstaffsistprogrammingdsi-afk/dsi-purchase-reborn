# Panduan Singkat Penggunaan Sistem Pembelian dan Gudang

Dokumen ini dibuat sebagai panduan praktis penggunaan sistem. Fokusnya adalah langkah kerja pengguna dari awal sampai akhir, termasuk contoh tindakan seperti klik tombol, isi form, scan QR lokasi, dan scan QR unit barang.

## Ringkasan Alur Sistem

Urutan penggunaan sistem secara umum:

1. Lengkapi `Master Data`
2. Buat `Purchase Request`
3. Buat transaksi `Pembelian`
4. Generate `Marking Code`
5. Pantau di `Tracking Pembelian`
6. Catat barang datang di `Inbound`
7. Lakukan scan, QC, dan simpan di `Penyimpanan`
8. Monitor stok per lokasi di `Gudang`
9. Lihat stok global di `Stok`
10. Kirim barang ke cabang lewat `Outbound`
11. Cek status per unit lewat `Stock Unit`
12. Audit pergerakan lewat `Stock Movement`
13. Lihat analisa di `Reporting`
14. Lihat hasil biaya di `Kalkulasi HPP`

## Sebelum Mulai

Sebelum user melakukan transaksi, pastikan data berikut sudah tersedia:

- Produk
- Kategori Produk
- Tipe Produk
- Gudang
- Lokasi gudang
- Satuan produk
- Divisi
- Supplier
- Kontak supplier

Jika data dasar belum ada, transaksi berikutnya biasanya tidak bisa diproses dengan baik.

## 1. Tutorial Isi Master Data

### A. Menambah Gudang

1. Buka menu `Master Data`
2. Pilih submenu `Gudang`
3. Klik tombol `Tambah Gudang`
4. Isi data gudang
5. Pilih tipe gudang:
   `Gudang Utama` untuk gudang pusat
   `Gudang Cabang` untuk gudang cabang
6. Klik `Simpan`

Gunakan langkah ini untuk membuat seluruh gudang yang akan dipakai sebagai sumber, tujuan request, atau tujuan pengiriman.

### B. Menambah Produk

1. Buka `Master Data`
2. Pilih `Produk`
3. Klik `Tambah Produk`
4. Isi identitas produk sesuai kebutuhan perusahaan
5. Pastikan kategori, tipe, dan satuan produk sudah benar
6. Klik `Simpan`

### C. Menambah Supplier

1. Buka `Master Data`
2. Pilih `Supplier`
3. Klik `Tambah Supplier`
4. Isi nama supplier dan data lain yang dibutuhkan
5. Klik `Simpan`
6. Jika perlu PIC supplier, buka `Kontak Supplier`
7. Tambahkan kontak supplier sesuai vendor yang sudah dibuat

### D. Menambah Lokasi Gudang

1. Pastikan gudang utama sudah dibuat
2. Buka area `Gudang`
3. Tambahkan zona atau lokasi penyimpanan
4. Simpan layout lokasi
5. Jika sistem menyediakan QR lokasi, unduh atau cetak QR lokasi

QR lokasi ini nantinya dipakai pada proses `Penyimpanan`.

## 2. Tutorial Membuat Purchase Request

Menu ini dipakai oleh gudang cabang atau unit peminta.

### Langkah membuat PR

1. Buka menu `Purchase Request`
2. Pada form `Form Purchase Request`, isi:
   `Gudang Request`
   `Divisi Request`
   `Catatan` bila diperlukan
3. Pada bagian item, isi:
   `Produk`
   `Qty Request`
   `Qty Approved`
   `Catatan Item`
4. Jika item lebih dari satu, klik `Tambah Item`
5. Ulangi pengisian produk sesuai kebutuhan
6. Jika masih ingin disimpan sementara, klik `Simpan Draft`
7. Jika PR sudah siap dikirim ke proses berikutnya, klik `Submit`

### Catatan penggunaan

- Tombol `Approve` umumnya dipakai oleh user yang berwenang
- Jika PR sudah approved, form tidak bisa diedit lagi
- Jika ingin membuat PR baru saat sedang membuka PR lama, klik tombol `Baru`

### Contoh alur singkat

1. User cabang buka `Purchase Request`
2. Pilih `Gudang Request` cabang A
3. Pilih `Divisi Request`
4. Tambah item produk A qty 10
5. Tambah item produk B qty 5
6. Klik `Submit`

Hasil:

- PR tercatat
- Procurement bisa menggunakan PR tersebut pada proses pembelian

## 3. Tutorial Membuat Pembelian

Menu ini dipakai tim procurement untuk membuat transaksi pembelian.

### Langkah membuat header pembelian

1. Buka menu `Pembelian`
2. Isi data utama pembelian:
   `Nomor Batch`
   `Negara`
   `Kurs`
   `Target CBM`
3. Klik `Simpan`

### Langkah menambahkan detail pembelian

1. Setelah header pembelian tersimpan, tambahkan detail pembelian
2. Klik tombol seperti `Tambah Detail Pembelian` atau area tambah detail invoice
3. Isi data item pembelian:
   produk
   supplier
   qty
   satuan
   harga
   gudang tujuan
   divisi tujuan
4. Jika pembelian berasal dari PR, lakukan link atau fulfill ke item PR yang sesuai
5. Simpan detail pembelian

### Hal yang perlu diperhatikan

- Pastikan supplier benar
- Pastikan gudang tujuan benar
- Pastikan link ke PR sesuai agar kebutuhan cabang dapat ditelusuri
- Jika salah input pada header pembelian, perbaiki lalu klik `Simpan`

## 4. Tutorial Generate Marking Code

Menu ini dipakai setelah detail pembelian siap dan supplier sudah ditentukan.

### Langkah generate marking code

1. Buka menu `Marking Code`
2. Pada panel `Detail Pembelian`, cari item dengan kolom pencarian `Cari produk`
3. Centang satu atau beberapa detail pembelian yang akan dibuatkan marking code
4. Pastikan item yang dipilih berasal dari supplier yang sama
5. Pada panel `Generator`, isi:
   `Kode Kota` (`GZ` atau `YW`)
   `Shipment` (`AIR` atau `SEA`)
   `Kemasan Karton`
6. Periksa preview dengan format `KOTA/BATCH/LUMINA/TANGGAL/SHIPMENT/COUNTER`
7. Klik `Simpan`

### Setelah berhasil

1. Lihat hasilnya di tabel riwayat `Marking Code`
2. Download file marking code jika diperlukan
3. Kirim marking code tersebut ke supplier
4. Minta supplier melampirkan marking code pada barang atau dokumen pengiriman

### Catatan

- Satu marking code hanya bisa dibuat untuk item dengan supplier yang sama
- Pembelian harus memiliki nomor batch
- Tanggal pada marking code berasal dari tanggal pembuatan pembelian dalam zona waktu WIB
- Counter bertambah secara global untuk setiap tanggal pembelian dan tidak digunakan ulang
- Jika belum memilih detail pembelian, sistem akan meminta minimal satu item dipilih

## 5. Tutorial Tracking Pembelian

Menu ini dipakai untuk memantau progres pembelian.

### Langkah penggunaan

1. Buka `Tracking Pembelian`
2. Cari nomor pembelian atau item yang ingin dipantau
3. Lihat kolom tracking untuk mengetahui status terakhir
4. Gunakan informasi ini untuk follow up ke supplier atau ke tim internal

### Contoh penggunaan

- Cek apakah barang masih diproses
- Cek apakah barang sudah dikirim
- Cek apakah barang sudah siap masuk inbound

## 6. Tutorial Mencatat Barang Datang di Inbound

Menu `Inbound` dipakai saat barang sudah tiba di gudang utama.

### Langkah membuat inbound dari marking code

1. Buka menu `Inbound`
2. Klik tombol `Tambah Inbound`
3. Isi:
   `Gudang Penerima`
   `Tanggal Terima`
   `Catatan Inbound` bila ada
4. Pada bagian `Scan Marking Code`, scan QR marking code atau ketik nilainya
5. Klik tombol `Scan`
6. Sistem akan otomatis mengisi `Item Inbound` dari marking code yang valid
7. Periksa tiap baris item:
   `Item Pembelian`
   `Expected Qty`
   `Received Qty`
   `Catatan`
8. Jika ada item tambahan, klik `Tambah Item`
9. Jika ada selisih jumlah datang, sesuaikan `Received Qty`
10. Klik `Simpan Inbound`

### Alternatif jika tidak scan marking code

1. Klik `Tambah Inbound`
2. Isi gudang dan tanggal terima
3. Tambahkan item manual pada bagian `Item Inbound`
4. Pilih `Item Pembelian`
5. Isi `Expected Qty`
6. Isi `Received Qty`
7. Klik `Simpan Inbound`

### Setelah inbound tersimpan

1. Data kedatangan masuk ke daftar inbound
2. Dari daftar inbound, user dapat melakukan `Print QR`
3. QR ini akan dipakai untuk identifikasi unit barang pada proses berikutnya

## 7. Tutorial Penyimpanan Barang dan QC

Menu `Penyimpanan` adalah salah satu tahap paling penting karena di sini user memilih lokasi, menentukan kondisi barang, scan unit, lalu submit penyimpanan.

Subtitle pada halaman ini menjelaskan alurnya dengan jelas: `Scan lokasi, pilih kondisi, lalu scan QR barang satu per satu.`

### A. Menyiapkan session penyimpanan

1. Buka menu `Penyimpanan`
2. Pada kartu `Lokasi & Kondisi`, scan QR lokasi atau ketik kode lokasi pada input:
   `Scan QR lokasi atau ketik kode lokasi`
3. Tekan `Enter` atau klik tombol scan di samping input
4. Pastikan lokasi aktif tampil dengan benar
5. Pilih kondisi barang:
   `Good`
   `Bad`
6. Jika barang memiliki expired date, isi `Expired date` bila diperlukan
7. Klik `Mulai Session`

### B. Scan unit barang satu per satu

1. Setelah session aktif, pindah ke kartu `Scan Barang`
2. Pada input `Scan QR barang`, scan QR unit barang
3. Tekan `Enter` atau klik tombol scan
4. Ulangi scan untuk setiap unit
5. Pastikan semua unit yang discan muncul di tabel daftar scan

Tabel akan menampilkan informasi seperti:

- QR Barang
- Produk
- Purchase Detail

### C. Jika kondisi barang `Bad`

1. Pilih kondisi `Bad` sebelum memulai session
2. Setelah scan barang, isi `Detail Kerusakan` pada setiap baris item
3. Pastikan semua item bad sudah memiliki keterangan kerusakan
4. Sistem tidak akan mengizinkan submit jika detail kerusakan masih kosong

### D. Menyelesaikan penyimpanan

1. Periksa jumlah item yang sudah discan
2. Pastikan lokasi dan kondisi sudah benar
3. Klik `Submit Penyimpanan`

### Contoh alur praktis

1. User datang ke rak gudang
2. Scan QR lokasi rak
3. Pilih kondisi `Good`
4. Klik `Mulai Session`
5. Scan QR unit barang 1
6. Scan QR unit barang 2
7. Scan QR unit barang 3
8. Setelah semua selesai, klik `Submit Penyimpanan`

Hasil:

- Unit barang tercatat masuk ke lokasi tersebut
- Status unit berubah menjadi tersimpan
- Barang siap dipantau di menu gudang dan stok

## 8. Tutorial Monitoring di Menu Gudang

Menu `Gudang` dipakai untuk melihat stok berdasarkan lokasi fisik.

### Langkah penggunaan

1. Buka menu `Gudang`
2. Pilih gudang yang ingin dilihat
3. Buka lokasi atau area penyimpanan
4. Periksa produk dan qty pada lokasi tersebut
5. Gunakan menu ini untuk memastikan barang benar-benar tersimpan di rak yang tepat

### Cocok dipakai untuk

- Cek isi per lokasi
- Audit penempatan barang
- Verifikasi hasil proses penyimpanan

## 9. Tutorial Melihat Stok Global

Menu `Stok` dipakai untuk melihat ringkasan stok seluruh gudang.

### Langkah penggunaan

1. Buka menu `Stok`
2. Gunakan filter jika tersedia
3. Cari produk yang ingin dicek
4. Lihat total stok yang tersedia secara global

Gunakan menu ini sebelum membuat outbound atau saat ingin melihat apakah perlu pembelian ulang.

## 10. Tutorial Pengeluaran Barang di Outbound

Menu `Outbound` dipakai untuk pengiriman dari gudang utama ke gudang cabang.

### A. Membuat draft outbound

1. Buka menu `Outbound`
2. Pada panel `Buat Outbound`, isi salah satu cara berikut:

Jika pengiriman berdasarkan PR:

1. Pilih `Dari PR`
2. Pilih PR yang statusnya approved
3. Sistem akan otomatis mengisi:
   `Gudang Utama`
   `Gudang Cabang`
4. Isi `Catatan` bila diperlukan
5. Klik `Buat Draft`

Jika pengiriman tidak berdasarkan PR:

1. Kosongkan field `Dari PR`
2. Pilih `Gudang Utama`
3. Pilih `Gudang Cabang`
4. Isi `Catatan`
5. Klik `Buat Draft`

### B. Menambahkan item outbound

1. Setelah draft dibuat, pilih draft tersebut dari daftar riwayat outbound
2. Pada panel `Detail Outbound`, klik `Tambah Item`
3. Tambahkan item barang yang akan dikirim
4. Isi rencana qty jika diperlukan pada kolom `Rencana`

### C. Scan unit barang untuk outbound

1. Pada kolom `Scan QR`, scan atau ketik QR unit barang
2. Klik `Scan`
3. Ulangi untuk semua unit yang akan dikirim
4. Periksa daftar unit yang muncul pada detail item

### D. Jika ada selisih

1. Isi `Alasan Variance` jika qty lebih, kurang, atau item tanpa PR
2. Pastikan alasan diisi sebelum submit kirim

### E. Mengirim outbound

1. Setelah semua unit discan, klik `Submit Kirim`
2. Jika transaksi batal, klik `Cancel`

### Catatan penting

- QR yang discan harus sesuai dengan item outbound
- QR harus sudah berstatus stored atau tersimpan
- Jika QR tidak valid, sistem dapat menolak scan

## 11. Tutorial Cek Status Unit Barang

Menu `Stock Unit` dipakai untuk melacak status unit per pcs.

### Langkah scan stock unit

1. Buka menu `Stock Unit`
2. Pada kartu scan, tempel hasil scanner ke input QR
3. Tekan `Enter` atau klik tombol `Scan`
4. Lihat hasil pada panel `Hasil Pencarian`

Informasi yang bisa dilihat:

- QR Value
- Status
- Kondisi
- Produk
- Purchase Detail
- Gudang
- Lokasi
- Piece No
- Stored At
- Stored By

### Tombol tambahan

- Klik `Reset` jika ingin menghapus hasil pencarian dan scan QR lain

### Contoh penggunaan

- Cek apakah unit masih di gudang
- Cek unit sudah dialokasikan outbound atau belum
- Cek lokasi terakhir unit berada

## 12. Tutorial Lihat Stock Movement

Menu `Stock Movement` dipakai untuk melihat riwayat mutasi barang.

### Langkah penggunaan

1. Buka menu `Stock Movement`
2. Gunakan filter seperti gudang atau produk jika tersedia
3. Cari unit atau barang yang ingin diaudit
4. Lihat urutan perpindahan dari inbound, penyimpanan, perpindahan, sampai outbound

Menu ini sangat berguna ketika ada selisih stok atau saat melakukan penelusuran histori unit.

## 13. Tutorial Reporting

Menu `Reporting` dipakai oleh supervisor, finance, atau manajemen.

### A. Warehouse Stock Value

1. Buka `Reporting`
2. Pilih `Warehouse Stock Value`
3. Pilih filter gudang bila diperlukan
4. Lihat nilai stok per gudang

### B. Branch Monthly Spending

1. Buka `Reporting`
2. Pilih `Branch Monthly Spending`
3. Pilih gudang cabang atau periode bila diperlukan
4. Lihat total pengeluaran bulanan berdasarkan outbound

### C. Expiring Goods

1. Buka `Reporting`
2. Pilih `Expiring Goods`
3. Gunakan filter gudang jika perlu
4. Lihat barang yang expired atau mendekati expired

## 14. Tutorial Kalkulasi HPP

Menu `Kalkulasi HPP` atau `Hasil Kalkulasi` dipakai untuk melihat hasil perhitungan biaya pokok.

### Langkah penggunaan

1. Pastikan `Template Kalkulasi`, `Item Kalkulasi`, dan `Operand Kalkulasi` pada master data sudah disiapkan
2. Buka menu `Kalkulasi HPP`
3. Lihat hasil kalkulasi yang tersedia
4. Gunakan hasil ini untuk evaluasi biaya barang dan kebutuhan analisa margin

## Contoh Alur Operasional Lengkap

Berikut contoh alur singkat dari awal sampai akhir:

1. Admin master data membuat gudang utama, gudang cabang, produk, supplier, dan lokasi
2. Gudang cabang membuat `Purchase Request`
3. Procurement membuat `Pembelian` dan link ke item PR
4. Procurement generate `Marking Code` lalu kirim ke supplier
5. Supplier mengirim barang dengan marking code
6. Gudang pusat buka `Inbound`, klik `Tambah Inbound`, scan marking code, lalu `Simpan Inbound`
7. Gudang cetak QR unit jika diperlukan
8. Petugas gudang buka `Penyimpanan`
9. Scan `QR lokasi`
10. Pilih kondisi `Good` atau `Bad`
11. Klik `Mulai Session`
12. Scan `QR unit barang` satu per satu
13. Klik `Submit Penyimpanan`
14. Supervisor cek hasilnya di menu `Gudang` dan `Stok`
15. Saat barang akan dikirim ke cabang, user buat `Outbound`
16. Scan `QR unit barang` yang akan dikirim
17. Klik `Submit Kirim`
18. Jika ingin melacak satu unit tertentu, buka `Stock Unit` lalu scan QR unit tersebut

## Tips Penggunaan

- Isi master data dengan lengkap sebelum memulai transaksi
- Gunakan PR sebagai dasar pembelian agar kebutuhan cabang mudah ditelusuri
- Kirim marking code ke supplier sebelum barang dikirim
- Saat penyimpanan, selalu scan `QR lokasi` terlebih dahulu
- Setelah lokasi aktif, baru scan `QR unit barang`
- Untuk barang rusak, pilih kondisi `Bad` dan isi detail kerusakan
- Sebelum outbound, pastikan unit sudah berstatus tersimpan
- Gunakan `Stock Unit` dan `Stock Movement` saat audit atau investigasi selisih

## Catatan

Panduan ini disusun berdasarkan alur menu dan istilah yang ada di sistem saat ini. Pada beberapa bagian, nama field tambahan dapat sedikit berbeda tergantung data dan hak akses user, tetapi alur kerja utamanya tetap sama.

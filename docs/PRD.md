# Product Requirements Document (PRD) — GudangKu

**Nama Produk:** GudangKu (Sistem Manajemen Inventori UMKM Berbasis Web)  
**Penyusun:** Gian Ariel Alif Musodik (2311103050)  
**Mata Kuliah:** Analisis dan Desain Sistem Informasi  
**Versi Dokumen:** 1.0 (Revised Tech Stack & Updated UX Flow)  
**Tanggal:** 2 Desember 2026  

---

## 1. Ringkasan Eksekutif & Tujuan Produk

### 1.1 Latar Belakang
Pelaku Usaha Mikro, Kecil, dan Menengah (UMKM) sering mengalami kendala dalam pencatatan stok barang secara manual, seperti selisih catatan inventori, keterlambatan mengetahui stok yang hampir habis, serta sulitnya melacak riwayat barang masuk dan keluar per periode. **GudangKu** hadir sebagai aplikasi web terpusat untuk membantu pemilik UMKM (*owner*) dan staf gudang mengelola inventori secara akurat, *real-time*, dan terdokumentasi.

### 1.2 Tujuan Utama
1. Menyediakan sistem autentikasi multi-peran (*Owner* dan *Staf Gudang*) dengan pembatasan hak akses berbasis peran (*Role-Based Access Control*).
2. Memfasilitasi pengelolaan master data barang dan data supplier secara terstruktur.
3. Menyediakan rekapan mingguan dan pencatatan langsung transaksi stok masuk serta stok keluar yang otomatis memperbarui jumlah stok barang.
4. Menyajikan pemantauan status ketersediaan stok secara *real-time* (Aman, Menipis, Habis).
5. Menyediakan laporan inventori lengkap dengan visualisasi grafik (**Chart.js**) serta fitur ekspor dokumen dalam format **PDF** dan **Excel**.

---

## 2. Arsitektur & Spesifikasi Teknologi (Tech Stack)

Dokumen ini memperbarui spesifikasi teknis dari dokumen SRS awal agar selaras dengan arsitektur *modern web* berbasis JavaScript *full-stack*:

| Komponen | Teknologi / Alat | Keterangan Penggunaan |
| :--- | :--- | :--- |
| **Frontend Framework** | React.js (Vite) | Membangun antarmuka *Single Page Application* (SPA) yang cepat dan reaktif. |
| **Styling UI** | Tailwind CSS | Framework CSS berbasis utilitas untuk desain antarmuka responsif dan konsisten. |
| **Routing Frontend** | React Router DOM | Pengelolaan navigasi halaman dan proteksi rute berdasarkan status login & peran. |
| **Backend Runtime & Framework** | Node.js + Express.js | RESTful API untuk logika bisnis, validasi transaksi, dan autentikasi. |
| **Keamanan & Autentikasi** | JSON Web Token (JWT) & `bcryptjs` | *Hashing* kata sandi dan otorisasi token pada setiap permintaan API. |
| **Database** | MySQL (`gudangku_db`) | Basis data relasional untuk menyimpan pengguna, barang, supplier, dan transaksi stok. |
| **Visualisasi Grafik** | Chart.js (`react-chartjs-2`) | Penyajian grafik analitik inventori pada halaman laporan. |
| **Ekspor Laporan** | `jspdf` / `jspdf-autotable` & `xlsx` | Mengunduh laporan inventori ke dalam format **PDF** dan **Excel (`.xlsx`)**. |
| **Arsitektur Sistem** | Client-Server (REST API) | Komunikasi data menggunakan format JSON melalui metode HTTP (`GET`, `POST`, `PUT`, `DELETE`). |

---

## 3. Peran Pengguna & Matriks Hak Akses (User Roles)

Aplikasi memiliki dua peran pengguna dengan batasan akses berikut:

| Modul / Fitur | Pemilik UMKM (`owner`) | Staf Gudang (`staf_gudang`) |
| :--- | :---: | :---: |
| Registrasi Akun Usaha Baru | Ya | Tidak |
| Login ke Sistem | Ya | Ya |
| Manajemen Akun Staf Gudang (Tambah & Lihat Staf) | Ya | Tidak |
| Manajemen Data Barang (Tambah, Ubah, Hapus, Cari) | Ya | Hanya Lihat & Cari |
| Manajemen Data Supplier (Tambah, Ubah, Hapus, Cari) | Ya | Hanya Lihat & Cari |
| Rekapan Mingguan & Pencatatan Stok Masuk | Ya | Ya |
| Rekapan Mingguan & Pencatatan Stok Keluar | Ya | Ya |
| Pemantauan Stok Real-time (Aman / Menipis / Habis) | Ya | Ya |
| Laporan Inventori (Grafik Chart.js + Unduh PDF & Excel) | Ya | Tidak |

---

## 4. Rancangan Struktur Basis Data (`gudangku_db`)

### 4.1 Tabel `users`
Menyimpan data akun pemilik UMKM dan staf gudang.
* `id` (`INT`, Primary Key, Auto Increment)
* `nama` (`VARCHAR(100)`, Not Null)
* `nama_usaha` (`VARCHAR(150)`, Nullable — diisi saat registrasi *owner*)
* `email` (`VARCHAR(100)`, Unique, Not Null)
* `password` (`VARCHAR(255)`, Not Null — terenkripsi `bcryptjs`)
* `role` (`ENUM('owner', 'staf_gudang')`, Not Null)
* `owner_id` (`INT`, Nullable, Foreign Key -> `users.id` — relasi pemilik yang membuat akun staf)
* `created_at` (`TIMESTAMP`, Default Current Timestamp)

### 4.2 Tabel `barang`
Menyimpan katalog barang inventori.
* `id` (`INT`, Primary Key, Auto Increment)
* `nama_barang` (`VARCHAR(150)`, Not Null)
* `kategori` (`VARCHAR(100)`, Not Null)
* `satuan` (`VARCHAR(50)`, Not Null — contoh: `pcs`, `kg`, `box`)
* `supplier_id` (`INT`, Nullable, Foreign Key -> `supplier.id` — asal supplier default barang)
* `stok_minimum` (`INT`, Default `0`)
* `stok_saat_ini` (`INT`, Default `0` — diperbarui otomatis oleh transaksi stok)
* `created_at` (`TIMESTAMP`, Default Current Timestamp)

### 4.3 Tabel `supplier`
Menyimpan data pemasok barang UMKM.
* `id` (`INT`, Primary Key, Auto Increment)
* `nama_supplier` (`VARCHAR(150)`, Not Null)
* `alamat` (`TEXT`, Not Null)
* `no_telepon` (`VARCHAR(30)`, Not Null)
* `kontak_person` (`VARCHAR(100)`, Not Null)
* `created_at` (`TIMESTAMP`, Default Current Timestamp)

### 4.4 Tabel `stok_masuk`
Menyimpan riwayat penerimaan barang masuk.
* `id` (`INT`, Primary Key, Auto Increment)
* `barang_id` (`INT`, Foreign Key -> `barang.id`)
* `supplier_id` (`INT`, Nullable, Foreign Key -> `supplier.id`)
* `user_id` (`INT`, Foreign Key -> `users.id`)
* `jumlah_masuk` (`INT`, Not Null)
* `tanggal_masuk` (`DATE`, Not Null)
* `keterangan` (`TEXT`, Nullable)
* `created_at` (`TIMESTAMP`, Default Current Timestamp)

### 4.5 Tabel `stok_keluar`
Menyimpan riwayat pengeluaran barang.
* `id` (`INT`, Primary Key, Auto Increment)
* `barang_id` (`INT`, Foreign Key -> `barang.id`)
* `user_id` (`INT`, Foreign Key -> `users.id`)
* `jumlah_keluar` (`INT`, Not Null)
* `tanggal_keluar` (`DATE`, Not Null)
* `keterangan` (`TEXT`, Nullable)
* `created_at` (`TIMESTAMP`, Default Current Timestamp)

---

## 5. Spesifikasi Kebutuhan Fungsional (Product Features)

### Fitur 1: Autentikasi Multi-Peran (Login)
* **Deskripsi:** Pengguna masuk menggunakan `email` dan `password` pada satu halaman login terpadu.
* **Alur Sistem:**
  1. Sistem memverifikasi kecocokan email dan password di tabel `users`.
  2. Jika valid, server mengirimkan JWT token beserta objek profil pengguna (`id`, `nama`, `nama_usaha`, `role`).
  3. Frontend menyimpan sesi di `localStorage` dan mengarahkan pengguna ke halaman Dashboard sesuai perannya.
  4. Jika tidak valid, tampilkan notifikasi kesalahan *"Email atau password salah."*
* **Endpoint API:** `POST /api/auth/login`

### Fitur 2: Registrasi Pemilik UMKM & Manajemen Akun Staf
* **Deskripsi:** Calon pemilik UMKM dapat membuat akun usaha baru melalui halaman Registrasi. Setelah login, *owner* dapat membuat dan memantau daftar akun *staf_gudang* melalui Dashboard.
* **Aturan Bisnis:**
  * Email tidak boleh duplikat pada tabel `users`.
  * Akun yang dibuat melalui form registrasi publik otomatis berstatus `owner`.
  * Akun yang dibuat dari dalam Dashboard oleh `owner` otomatis berstatus `staf_gudang`.
* **Endpoint API:**
  * `POST /api/auth/register`
  * `GET /api/auth/staf` (Khusus `owner`)
  * `POST /api/auth/staf` (Khusus `owner`)

### Fitur 3: Manajemen Data Barang (Modul Terpisah)
* **Deskripsi:** Halaman khusus untuk mengelola master data barang (`/barang`), terpisah dari halaman data supplier sesuai struktur SRS.
* **Kebutuhan Fungsional:**
  * Menampilkan daftar seluruh barang dalam tabel (Nama Barang, Kategori, Satuan, Stok Minimum, Stok Saat Ini).
  * Fitur pencarian *real-time* berdasarkan nama barang, kategori, atau satuan.
  * Khusus `owner`: dapat menambah barang baru, mengedit data barang, dan menghapus barang dengan konfirmasi.
* **Endpoint API:** `GET /api/barang`, `POST /api/barang`, `PUT /api/barang/:id`, `DELETE /api/barang/:id`

### Fitur 4: Manajemen Data Supplier (Modul Terpisah)
* **Deskripsi:** Halaman khusus untuk mengelola master data pemasok (`/supplier`), terpisah dari halaman data barang sesuai struktur SRS.
* **Kebutuhan Fungsional:**
  * Menampilkan daftar seluruh supplier dalam tabel (Nama Supplier, Kontak Person, No. Telepon, Alamat).
  * Fitur pencarian berdasarkan nama supplier, kontak person, nomor telepon, atau alamat.
  * Khusus `owner`: dapat menambah supplier baru, mengubah data supplier, dan menghapus data supplier.
* **Endpoint API:** `GET /api/supplier`, `POST /api/supplier`, `PUT /api/supplier/:id`, `DELETE /api/supplier/:id`

### Fitur 5 & 6: Rekapan Mingguan & Pencatatan Stok Masuk / Stok Keluar
* **Deskripsi:** Halaman operasional transaksi stok (`/transaksi-stok`) yang dirancang dengan tampilan utama berupa **rekapan mingguan** dan tombol input langsung di atas tabel.
* **Alur Antarmuka & Bisnis:**
  1. **Tampilan Utama (Rekapan Mingguan):** Saat halaman dibuka, sistem langsung menampilkan tabel gabungan riwayat barang masuk dan keluar pada minggu berjalan (dengan filter pemilih minggu `type="week"` serta opsi tampilkan semua minggu) beserta ringkasan total transaksi, total masuk, dan total keluar.
  2. **Tombol Aksi di Pojok Kanan Atas Tabel:** Tersedia tombol **`+ Catat Stok Masuk`** dan **`- Catat Stok Keluar`** persis di pojok kanan atas tabel laporan.
  3. **Input Langsung:** Saat salah satu tombol diklik, form pencatatan terbuka di atas tabel sehingga *owner* maupun *staf_gudang* dapat langsung menginputkan data transaksi secara mandiri di aplikasi.
  4. **Otomatisasi & Validasi Stok:**
     * **Stok Masuk:** Menambahkan transaksi ke `stok_masuk` dan otomatis menambah `stok_saat_ini` pada tabel `barang` menggunakan transaksi database (`BEGIN` / `COMMIT`).
     * **Stok Keluar:** Memvalidasi bahwa `jumlah_keluar <= stok_saat_ini`. Jika melebihi stok tersedia, transaksi ditolak dengan pesan peringatan. Jika valid, transaksi disimpan ke `stok_keluar` dan `stok_saat_ini` otomatis dikurangi.
* **Endpoint API:** `GET /api/stok-masuk`, `POST /api/stok-masuk`, `GET /api/stok-keluar`, `POST /api/stok-keluar`

### Fitur 7: Pemantauan Stok Real-time
* **Deskripsi:** Halaman pemantauan ketersediaan barang (`/pemantauan-stok`) yang dapat diakses oleh *owner* dan *staf_gudang*.
* **Aturan Status Stok:**
  * **Habis (Merah):** `stok_saat_ini <= 0`
  * **Menipis (Kuning):** `stok_saat_ini > 0` dan `stok_saat_ini <= stok_minimum`
  * **Aman (Hijau):** `stok_saat_ini > stok_minimum`
* **Kebutuhan Fungsional:**
  * Menampilkan kartu ringkasan jumlah barang per status (Total, Aman, Menipis, Habis) yang dapat diklik sebagai filter cepat.
  * Dilengkapi kolom pencarian barang dan filter status.

### Fitur 8: Laporan Inventori (Chart.js + Ekspor PDF & Excel)
* **Deskripsi:** Halaman laporan analitik (`/laporan`) yang **khusus diakses oleh Pemilik UMKM (`owner`)**.
* **Kebutuhan Fungsional:**
  * Filter periode laporan berdasarkan rentang tanggal (`tanggal_awal` hingga `tanggal_akhir`) dan jenis laporan (Rekap Stok Masuk, Rekap Stok Keluar, atau Ringkasan Ketersediaan Stok).
  * Menampilkan tabel rekapitulasi data sesuai filter periode.
  * Menampilkan **grafik visualisasi interaktif menggunakan Chart.js** (perbandingan jumlah stok masuk vs stok keluar atau grafik stok per barang).
  * Menyediakan dua tombol unduh laporan:
    * **Unduh PDF** (`.pdf` dengan kop usaha, periode laporan, dan tabel terstruktur).
    * **Unduh Excel** (`.xlsx` siap olah untuk kebutuhan pembukuan dan audit UMKM).
* **Endpoint API:** `GET /api/laporan?start=...&end=...`

---

## 6. Kebutuhan Non-Fungsional & Desain UI

1. **Konsistensi Visual (Tailwind CSS):** Menggunakan palet warna biru gelap profesional (`blue-900` / `slate-800`) sebagai warna utama identitas aplikasi dengan komponen yang responsif di layar desktop maupun perangkat mobile.
2. **Integritas Data Transaksi:** Seluruh operasi perubahan stok (`stok_masuk` dan `stok_keluar`) wajib dijalankan di dalam *database transaction* (`beginTransaction`, `commit`, `rollback`) dengan penguncian baris (`FOR UPDATE`) untuk mencegah *race condition* atau stok minus.
3. **Keamanan Endpoint:** Seluruh endpoint data dilindungi *middleware* verifikasi JWT (`verifikasiToken`), dan endpoint khusus pemilik (`barang` write, `supplier` write, `laporan`, `staf`) dilindungi *middleware* `khususOwner`.

---

## 7. Roadmap Implementasi Pengembangan

| Tahap | Modul / Fitur | Status |
| :--- | :--- | :--- |
| **Tahap 1** | Setup Proyek (React Vite + Tailwind CSS, Express.js, MySQL `gudangku_db`) | Selesai |
| **Tahap 2** | Fitur 1 & 2: Autentikasi Multi-Peran, Registrasi Owner, & Manajemen Akun Staf | Selesai |
| **Tahap 3** | Fitur 3 & 4: Manajemen Data Barang & Manajemen Data Supplier (Terpisah sesuai SRS) | Selesai |
| **Tahap 4** | Fitur 5 & 6: Rekapan Mingguan & Pencatatan Stok Masuk / Keluar (Input Langsung) | Selesai |
| **Tahap 5** | Fitur 7: Pemantauan Stok Real-time (Aman / Menipis / Habis + Pencarian) | Selesai |
| **Tahap 6** | Fitur 8: Laporan Inventori (Chart.js + Unduh PDF & Excel) | Tahap Berikutnya |

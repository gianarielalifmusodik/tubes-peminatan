-- Skema Basis Data GudangKu (Single-Store UMKM Inventory)
CREATE DATABASE IF NOT EXISTS gudangku_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE gudangku_db;

-- 1. Tabel users (Pemilik UMKM & Staf Gudang)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  nama_usaha VARCHAR(150) NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('owner', 'staf_gudang') NOT NULL,
  owner_id INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_owner
    FOREIGN KEY (owner_id) REFERENCES users(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 2. Tabel supplier (Master Data Pemasok)
CREATE TABLE IF NOT EXISTS supplier (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama_supplier VARCHAR(150) NOT NULL,
  alamat TEXT NOT NULL,
  no_telepon VARCHAR(30) NOT NULL,
  kontak_person VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Tabel barang (Master Data Barang + Relasi Supplier)
CREATE TABLE IF NOT EXISTS barang (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama_barang VARCHAR(150) NOT NULL,
  kategori VARCHAR(100) NOT NULL,
  satuan VARCHAR(50) NOT NULL,
  supplier_id INT NULL,
  stok_minimum INT NOT NULL DEFAULT 0,
  stok_saat_ini INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_barang_supplier
    FOREIGN KEY (supplier_id) REFERENCES supplier(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 4. Tabel stok_masuk (Transaksi Penerimaan Barang)
CREATE TABLE IF NOT EXISTS stok_masuk (
  id INT AUTO_INCREMENT PRIMARY KEY,
  barang_id INT NOT NULL,
  supplier_id INT NULL,
  user_id INT NOT NULL,
  jumlah_masuk INT NOT NULL,
  tanggal_masuk DATE NOT NULL,
  keterangan TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_stok_masuk_barang
    FOREIGN KEY (barang_id) REFERENCES barang(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_stok_masuk_supplier
    FOREIGN KEY (supplier_id) REFERENCES supplier(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT fk_stok_masuk_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 5. Tabel stok_keluar (Transaksi Pengeluaran Barang)
CREATE TABLE IF NOT EXISTS stok_keluar (
  id INT AUTO_INCREMENT PRIMARY KEY,
  barang_id INT NOT NULL,
  user_id INT NOT NULL,
  jumlah_keluar INT NOT NULL,
  tanggal_keluar DATE NOT NULL,
  keterangan TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_stok_keluar_barang
    FOREIGN KEY (barang_id) REFERENCES barang(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_stok_keluar_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB;

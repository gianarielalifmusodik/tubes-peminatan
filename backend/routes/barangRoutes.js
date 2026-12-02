const express = require('express');
const pool = require('../config/db');
const { verifikasiToken, khususOwner } = require('../middleware/authMiddleware');

const router = express.Router();

function parseNonNegativeInt(value, fallback = 0) {
  if (value === undefined || value === null || value === '') return fallback;
  const num = Number(value);
  return Number.isInteger(num) && num >= 0 ? num : NaN;
}

// GET /api/barang?search=... (Menampilkan barang beserta asal supplier)
router.get('/', verifikasiToken, async (req, res) => {
  const search = (req.query.search || '').trim();

  try {
    let query = `
      SELECT
        b.*,
        s.nama_supplier,
        s.kontak_person,
        s.no_telepon
      FROM barang b
      LEFT JOIN supplier s ON b.supplier_id = s.id
    `;
    const params = [];

    if (search) {
      query += `
        WHERE b.nama_barang LIKE ?
           OR b.kategori LIKE ?
           OR b.satuan LIKE ?
           OR s.nama_supplier LIKE ?
      `;
      const keyword = `%${search}%`;
      params.push(keyword, keyword, keyword, keyword);
    }

    query += ' ORDER BY b.id DESC';

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil data barang.', error: error.message });
  }
});

// POST /api/barang (Tambah barang baru + pilih supplier - khusus owner)
router.post('/', verifikasiToken, khususOwner, async (req, res) => {
  const nama_barang = String(req.body.nama_barang || '').trim();
  const kategori = String(req.body.kategori || '').trim();
  const satuan = String(req.body.satuan || '').trim();
  const { supplier_id, stok_minimum, stok_saat_ini } = req.body;

  if (!nama_barang || !kategori || !satuan) {
    return res.status(400).json({ message: 'Nama barang, kategori, dan satuan wajib diisi.' });
  }

  const minStok = parseNonNegativeInt(stok_minimum, 0);
  const stokAwal = parseNonNegativeInt(stok_saat_ini, 0);

  if (Number.isNaN(minStok) || Number.isNaN(stokAwal)) {
    return res.status(400).json({ message: 'Stok minimum dan stok awal harus berupa bilangan bulat 0 atau lebih.' });
  }

  let supplierIdVal = null;
  if (supplier_id !== undefined && supplier_id !== null && supplier_id !== '') {
    supplierIdVal = Number(supplier_id);
    if (!Number.isInteger(supplierIdVal) || supplierIdVal <= 0) {
      return res.status(400).json({ message: 'Supplier yang dipilih tidak valid.' });
    }
  }

  try {
    if (supplierIdVal) {
      const [supRows] = await pool.query('SELECT id FROM supplier WHERE id = ?', [supplierIdVal]);
      if (supRows.length === 0) {
        return res.status(404).json({ message: 'Data supplier yang dipilih tidak ditemukan.' });
      }
    }

    const [result] = await pool.query(
      'INSERT INTO barang (nama_barang, kategori, satuan, supplier_id, stok_minimum, stok_saat_ini) VALUES (?, ?, ?, ?, ?, ?)',
      [nama_barang, kategori, satuan, supplierIdVal, minStok, stokAwal]
    );

    res.status(201).json({
      message: 'Data barang berhasil ditambahkan!',
      id: result.insertId,
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menambahkan data barang.', error: error.message });
  }
});

// PUT /api/barang/:id (Ubah data barang + supplier - khusus owner)
router.put('/:id', verifikasiToken, khususOwner, async (req, res) => {
  const barangId = Number(req.params.id);
  if (!Number.isInteger(barangId) || barangId <= 0) {
    return res.status(400).json({ message: 'ID barang tidak valid.' });
  }

  const nama_barang = String(req.body.nama_barang || '').trim();
  const kategori = String(req.body.kategori || '').trim();
  const satuan = String(req.body.satuan || '').trim();
  const { supplier_id, stok_minimum, stok_saat_ini } = req.body;

  if (!nama_barang || !kategori || !satuan) {
    return res.status(400).json({ message: 'Nama barang, kategori, dan satuan wajib diisi.' });
  }

  const minStok = parseNonNegativeInt(stok_minimum, 0);
  const stokKini = parseNonNegativeInt(stok_saat_ini, 0);

  if (Number.isNaN(minStok) || Number.isNaN(stokKini)) {
    return res.status(400).json({ message: 'Nilai stok harus berupa bilangan bulat 0 atau lebih.' });
  }

  let supplierIdVal = null;
  if (supplier_id !== undefined && supplier_id !== null && supplier_id !== '') {
    supplierIdVal = Number(supplier_id);
    if (!Number.isInteger(supplierIdVal) || supplierIdVal <= 0) {
      return res.status(400).json({ message: 'Supplier yang dipilih tidak valid.' });
    }
  }

  try {
    if (supplierIdVal) {
      const [supRows] = await pool.query('SELECT id FROM supplier WHERE id = ?', [supplierIdVal]);
      if (supRows.length === 0) {
        return res.status(404).json({ message: 'Data supplier yang dipilih tidak ditemukan.' });
      }
    }

    const [result] = await pool.query(
      'UPDATE barang SET nama_barang = ?, kategori = ?, satuan = ?, supplier_id = ?, stok_minimum = ?, stok_saat_ini = ? WHERE id = ?',
      [nama_barang, kategori, satuan, supplierIdVal, minStok, stokKini, barangId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Data barang tidak ditemukan.' });
    }

    res.json({ message: 'Data barang berhasil diperbarui!' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal memperbarui data barang.', error: error.message });
  }
});

// DELETE /api/barang/:id (Hapus data barang - khusus owner)
router.delete('/:id', verifikasiToken, khususOwner, async (req, res) => {
  const barangId = Number(req.params.id);
  if (!Number.isInteger(barangId) || barangId <= 0) {
    return res.status(400).json({ message: 'ID barang tidak valid.' });
  }

  try {
    const [result] = await pool.query('DELETE FROM barang WHERE id = ?', [barangId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Data barang tidak ditemukan.' });
    }

    res.json({ message: 'Data barang berhasil dihapus!' });
  } catch (error) {
    if (error.errno === 1451 || error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({
        message: 'Barang tidak dapat dihapus karena sudah memiliki riwayat transaksi stok masuk atau stok keluar.',
      });
    }
    res.status(500).json({ message: 'Gagal menghapus data barang.', error: error.message });
  }
});

module.exports = router;

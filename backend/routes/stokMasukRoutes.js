const express = require('express');
const pool = require('../config/db');
const { verifikasiToken } = require('../middleware/authMiddleware');

const router = express.Router();

function getTodayLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isValidDateString(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// GET /api/stok-masuk (Lihat riwayat stok masuk + nama barang, supplier, dan pencatat)
router.get('/', verifikasiToken, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        sm.id,
        sm.barang_id,
        b.nama_barang,
        b.satuan,
        sm.supplier_id,
        s.nama_supplier,
        sm.jumlah AS jumlah_masuk,
        sm.tanggal_masuk,
        sm.keterangan,
        sm.user_id,
        u.nama AS nama_pencatat
      FROM stok_masuk sm
      JOIN barang b ON sm.barang_id = b.id
      LEFT JOIN supplier s ON sm.supplier_id = s.id
      LEFT JOIN users u ON sm.user_id = u.id
      ORDER BY sm.id DESC
    `);

    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil data stok masuk.', error: error.message });
  }
});

// POST /api/stok-masuk (Catat stok masuk & otomatis tambah stok_saat_ini)
router.post('/', verifikasiToken, async (req, res) => {
  const barangId = Number(req.body.barang_id);
  const jumlah = Number(req.body.jumlah_masuk);
  const { supplier_id, tanggal_masuk, keterangan } = req.body;

  if (!Number.isInteger(barangId) || barangId <= 0 || !Number.isInteger(jumlah) || jumlah <= 0) {
    return res.status(400).json({ message: 'Barang dan jumlah masuk (bilangan bulat lebih dari 0) wajib diisi.' });
  }

  const tanggal = tanggal_masuk ? String(tanggal_masuk).trim() : getTodayLocalDate();
  if (!isValidDateString(tanggal)) {
    return res.status(400).json({ message: 'Format tanggal masuk tidak valid (gunakan YYYY-MM-DD).' });
  }

  let supplierIdVal = null;
  if (supplier_id !== undefined && supplier_id !== null && supplier_id !== '') {
    supplierIdVal = Number(supplier_id);
    if (!Number.isInteger(supplierIdVal) || supplierIdVal <= 0) {
      return res.status(400).json({ message: 'Supplier yang dipilih tidak valid.' });
    }
  }

  const catatan = String(keterangan || '').trim() || null;

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [barangRows] = await conn.query(
      'SELECT id, nama_barang, stok_saat_ini FROM barang WHERE id = ? FOR UPDATE',
      [barangId]
    );
    if (barangRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Data barang tidak ditemukan.' });
    }

    if (supplierIdVal) {
      const [supplierRows] = await conn.query('SELECT id FROM supplier WHERE id = ?', [supplierIdVal]);
      if (supplierRows.length === 0) {
        await conn.rollback();
        return res.status(404).json({ message: 'Data supplier tidak ditemukan.' });
      }
    }

    const [insertRes] = await conn.query(
      `INSERT INTO stok_masuk (barang_id, supplier_id, user_id, jumlah, tanggal_masuk, keterangan)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [barangId, supplierIdVal, req.user.id, jumlah, tanggal, catatan]
    );

    await conn.query(
      'UPDATE barang SET stok_saat_ini = stok_saat_ini + ? WHERE id = ?',
      [jumlah, barangId]
    );

    await conn.commit();

    res.status(201).json({
      message: `Stok masuk (+${jumlah}) untuk "${barangRows[0].nama_barang}" berhasil dicatat!`,
      id: insertRes.insertId,
    });
  } catch (error) {
    await conn.rollback();
    res.status(500).json({ message: 'Gagal mencatat stok masuk.', error: error.message });
  } finally {
    conn.release();
  }
});

module.exports = router;

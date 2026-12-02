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

// GET /api/stok-keluar (Lihat riwayat stok keluar + nama barang, satuan & pencatat)
router.get('/', verifikasiToken, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        sk.id,
        sk.barang_id,
        b.nama_barang,
        b.satuan,
        sk.jumlah AS jumlah_keluar,
        sk.tanggal_keluar,
        sk.keterangan,
        sk.user_id,
        u.nama AS nama_pencatat
      FROM stok_keluar sk
      JOIN barang b ON sk.barang_id = b.id
      LEFT JOIN users u ON sk.user_id = u.id
      ORDER BY sk.id DESC
    `);

    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil data stok keluar.', error: error.message });
  }
});

// POST /api/stok-keluar (Validasi stok mencukupi, simpan transaksi & kurangi stok_saat_ini)
router.post('/', verifikasiToken, async (req, res) => {
  const barangId = Number(req.body.barang_id);
  const jumlah = Number(req.body.jumlah_keluar);
  const { tanggal_keluar, keterangan } = req.body;

  if (!Number.isInteger(barangId) || barangId <= 0 || !Number.isInteger(jumlah) || jumlah <= 0) {
    return res.status(400).json({ message: 'Barang dan jumlah keluar (bilangan bulat lebih dari 0) wajib diisi.' });
  }

  const tanggal = tanggal_keluar ? String(tanggal_keluar).trim() : getTodayLocalDate();
  if (!isValidDateString(tanggal)) {
    return res.status(400).json({ message: 'Format tanggal keluar tidak valid (gunakan YYYY-MM-DD).' });
  }

  const catatan = String(keterangan || '').trim() || null;

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [barangRows] = await conn.query(
      'SELECT id, nama_barang, satuan, stok_saat_ini FROM barang WHERE id = ? FOR UPDATE',
      [barangId]
    );

    if (barangRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Data barang tidak ditemukan.' });
    }

    const barang = barangRows[0];
    const stokTersedia = Number(barang.stok_saat_ini);

    if (jumlah > stokTersedia) {
      await conn.rollback();
      return res.status(400).json({
        message: `Stok tidak mencukupi! Stok "${barang.nama_barang}" saat ini hanya ${stokTersedia} ${barang.satuan}.`,
      });
    }

    const [insertRes] = await conn.query(
      `INSERT INTO stok_keluar (barang_id, user_id, jumlah, tanggal_keluar, keterangan)
       VALUES (?, ?, ?, ?, ?)`,
      [barangId, req.user.id, jumlah, tanggal, catatan]
    );

    await conn.query(
      'UPDATE barang SET stok_saat_ini = stok_saat_ini - ? WHERE id = ?',
      [jumlah, barangId]
    );

    await conn.commit();

    res.status(201).json({
      message: `Stok keluar (-${jumlah}) untuk "${barang.nama_barang}" berhasil dicatat!`,
      id: insertRes.insertId,
    });
  } catch (error) {
    await conn.rollback();
    res.status(500).json({ message: 'Gagal mencatat stok keluar.', error: error.message });
  } finally {
    conn.release();
  }
});

module.exports = router;

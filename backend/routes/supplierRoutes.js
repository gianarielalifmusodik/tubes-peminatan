const express = require('express');
const pool = require('../config/db');
const { verifikasiToken, khususOwner } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/supplier?search=...
router.get('/', verifikasiToken, async (req, res) => {
  const search = (req.query.search || '').trim();

  try {
    let query = 'SELECT * FROM supplier';
    const params = [];

    if (search) {
      query += ' WHERE nama_supplier LIKE ? OR kontak_person LIKE ? OR no_telepon LIKE ? OR alamat LIKE ?';
      const keyword = `%${search}%`;
      params.push(keyword, keyword, keyword, keyword);
    }

    query += ' ORDER BY id DESC';

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil data supplier.', error: error.message });
  }
});

// POST /api/supplier (Tambah supplier - khusus owner)
router.post('/', verifikasiToken, khususOwner, async (req, res) => {
  const nama_supplier = String(req.body.nama_supplier || '').trim();
  const alamat = String(req.body.alamat || '').trim();
  const no_telepon = String(req.body.no_telepon || '').trim();
  const kontak_person = String(req.body.kontak_person || '').trim();

  if (!nama_supplier || !alamat || !no_telepon || !kontak_person) {
    return res.status(400).json({
      message: 'Nama supplier, alamat, nomor telepon, dan kontak person wajib diisi.',
    });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO supplier (nama_supplier, alamat, no_telepon, kontak_person) VALUES (?, ?, ?, ?)',
      [nama_supplier, alamat, no_telepon, kontak_person]
    );

    res.status(201).json({
      message: 'Data supplier berhasil ditambahkan!',
      id: result.insertId,
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menambahkan data supplier.', error: error.message });
  }
});

// PUT /api/supplier/:id (Ubah supplier - khusus owner)
router.put('/:id', verifikasiToken, khususOwner, async (req, res) => {
  const supplierId = Number(req.params.id);
  if (!Number.isInteger(supplierId) || supplierId <= 0) {
    return res.status(400).json({ message: 'ID supplier tidak valid.' });
  }

  const nama_supplier = String(req.body.nama_supplier || '').trim();
  const alamat = String(req.body.alamat || '').trim();
  const no_telepon = String(req.body.no_telepon || '').trim();
  const kontak_person = String(req.body.kontak_person || '').trim();

  if (!nama_supplier || !alamat || !no_telepon || !kontak_person) {
    return res.status(400).json({
      message: 'Nama supplier, alamat, nomor telepon, dan kontak person wajib diisi.',
    });
  }

  try {
    const [result] = await pool.query(
      'UPDATE supplier SET nama_supplier = ?, alamat = ?, no_telepon = ?, kontak_person = ? WHERE id = ?',
      [nama_supplier, alamat, no_telepon, kontak_person, supplierId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Data supplier tidak ditemukan.' });
    }

    res.json({ message: 'Data supplier berhasil diperbarui!' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal memperbarui data supplier.', error: error.message });
  }
});

// DELETE /api/supplier/:id (Hapus supplier - khusus owner)
router.delete('/:id', verifikasiToken, khususOwner, async (req, res) => {
  const supplierId = Number(req.params.id);
  if (!Number.isInteger(supplierId) || supplierId <= 0) {
    return res.status(400).json({ message: 'ID supplier tidak valid.' });
  }

  try {
    const [result] = await pool.query('DELETE FROM supplier WHERE id = ?', [supplierId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Data supplier tidak ditemukan.' });
    }

    res.json({ message: 'Data supplier berhasil dihapus!' });
  } catch (error) {
    if (error.errno === 1451 || error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({
        message: 'Supplier tidak dapat dihapus karena masih digunakan oleh data barang atau transaksi stok.',
      });
    }
    res.status(500).json({ message: 'Gagal menghapus data supplier.', error: error.message });
  }
});

module.exports = router;

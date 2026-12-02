const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { verifikasiToken, khususOwner } = require('../middleware/authMiddleware');

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

// 1. REGISTRASI PEMILIK UMKM (Fitur 2)
router.post('/register', async (req, res) => {
  const nama = String(req.body.nama || '').trim();
  const nama_usaha = String(req.body.nama_usaha || '').trim();
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || '');

  if (!nama || !nama_usaha || !email || !password) {
    return res.status(400).json({ message: 'Semua field (nama, nama usaha, email, password) wajib diisi.' });
  }

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: 'Format email tidak valid.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: 'Password minimal terdiri dari 6 karakter.' });
  }

  try {
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Email sudah terdaftar. Gunakan email lain.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      'INSERT INTO users (nama, nama_usaha, email, password, role) VALUES (?, ?, ?, ?, ?)',
      [nama, nama_usaha, email, hashedPassword, 'owner']
    );

    res.status(201).json({
      message: 'Registrasi berhasil! Silakan login menggunakan akun Anda.',
      userId: result.insertId,
    });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan pada server.', error: error.message });
  }
});

// 2. LOGIN PEMILIK UMKM & STAF GUDANG (Fitur 1)
router.post('/login', async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || '');

  if (!email || !password) {
    return res.status(400).json({ message: 'Email dan password wajib diisi.' });
  }

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    const user = rows[0];
    const passwordCocok = await bcrypt.compare(password, user.password);

    if (!passwordCocok) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    const payload = {
      id: user.id,
      nama: user.nama,
      nama_usaha: user.nama_usaha,
      email: user.email,
      role: user.role,
      owner_id: user.owner_id,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });

    res.json({
      message: 'Login berhasil!',
      token,
      user: payload,
    });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan pada server.', error: error.message });
  }
});

// 3. TAMBAH AKUN STAF GUDANG OLEH PEMILIK UMKM (Fitur 2)
router.post('/staf', verifikasiToken, khususOwner, async (req, res) => {
  const nama = String(req.body.nama || '').trim();
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || '');

  if (!nama || !email || !password) {
    return res.status(400).json({ message: 'Nama, email, dan password staf wajib diisi.' });
  }

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: 'Format email staf tidak valid.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: 'Password staf minimal terdiri dari 6 karakter.' });
  }

  try {
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Email staf sudah digunakan.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      'INSERT INTO users (nama, nama_usaha, email, password, role, owner_id) VALUES (?, ?, ?, ?, ?, ?)',
      [nama, req.user.nama_usaha || null, email, hashedPassword, 'staf_gudang', req.user.id]
    );

    res.status(201).json({
      message: 'Akun staf gudang berhasil dibuat!',
      staf: {
        id: result.insertId,
        nama,
        email,
        role: 'staf_gudang',
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menambahkan akun staf.', error: error.message });
  }
});

// 4. LIHAT DAFTAR AKUN STAF GUDANG (Konsep 1 Toko)
router.get('/staf', verifikasiToken, khususOwner, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, nama, email, role, owner_id, created_at FROM users WHERE role = ? ORDER BY created_at DESC',
      ['staf_gudang']
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil data staf.', error: error.message });
  }
});

// 5. HAPUS AKUN STAF GUDANG (Khusus Owner)
router.delete('/staf/:id', verifikasiToken, khususOwner, async (req, res) => {
  const stafId = Number(req.params.id);
  if (!Number.isInteger(stafId) || stafId <= 0) {
    return res.status(400).json({ message: 'ID staf tidak valid.' });
  }

  try {
    const [result] = await pool.query(
      'DELETE FROM users WHERE id = ? AND role = ?',
      [stafId, 'staf_gudang']
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Akun staf tidak ditemukan.' });
    }

    res.json({ message: 'Akun staf gudang berhasil dihapus!' });
  } catch (error) {
    if (error.errno === 1451 || error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({
        message: 'Akun staf tidak dapat dihapus karena sudah pernah mencatat transaksi stok.',
      });
    }
    res.status(500).json({ message: 'Gagal menghapus akun staf.', error: error.message });
  }
});

module.exports = router;

const express = require('express');
const pool = require('../config/db');
const { verifikasiToken, khususOwner } = require('../middleware/authMiddleware');

const router = express.Router();

function getLocalDateParts(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return { year, month, day, full: `${year}-${month}-${day}` };
}

function isValidDateString(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function tentukanStatusStok(stokSaatIni, stokMinimum) {
  const stok = Number(stokSaatIni ?? 0);
  const min = Number(stokMinimum ?? 0);

  if (stok <= 0) return 'Habis';
  if (stok <= min) return 'Menipis';
  return 'Aman';
}

// GET /api/laporan?start=YYYY-MM-DD&end=YYYY-MM-DD (Khusus Owner)
router.get('/', verifikasiToken, khususOwner, async (req, res) => {
  const today = getLocalDateParts();
  const defaultStart = `${today.year}-${today.month}-01`;

  const start = req.query.start ? String(req.query.start).trim() : defaultStart;
  const end = req.query.end ? String(req.query.end).trim() : today.full;

  if (!isValidDateString(start) || !isValidDateString(end)) {
    return res.status(400).json({ message: 'Format tanggal start/end tidak valid (gunakan YYYY-MM-DD).' });
  }

  if (start > end) {
    return res.status(400).json({ message: 'Tanggal awal tidak boleh lebih besar dari tanggal akhir.' });
  }

  try {
    const [stokMasuk] = await pool.query(
      `SELECT
        sm.id,
        sm.barang_id,
        b.nama_barang,
        b.kategori,
        b.satuan,
        sm.supplier_id,
        s.nama_supplier,
        sm.jumlah AS jumlah_masuk,
        sm.tanggal_masuk,
        sm.keterangan,
        u.nama AS nama_pencatat
      FROM stok_masuk sm
      JOIN barang b ON sm.barang_id = b.id
      LEFT JOIN supplier s ON sm.supplier_id = s.id
      LEFT JOIN users u ON sm.user_id = u.id
      WHERE sm.tanggal_masuk BETWEEN ? AND ?
      ORDER BY sm.tanggal_masuk DESC, sm.id DESC`,
      [start, end]
    );

    const [stokKeluar] = await pool.query(
      `SELECT
        sk.id,
        sk.barang_id,
        b.nama_barang,
        b.kategori,
        b.satuan,
        sk.jumlah AS jumlah_keluar,
        sk.tanggal_keluar,
        sk.keterangan,
        u.nama AS nama_pencatat
      FROM stok_keluar sk
      JOIN barang b ON sk.barang_id = b.id
      LEFT JOIN users u ON sk.user_id = u.id
      WHERE sk.tanggal_keluar BETWEEN ? AND ?
      ORDER BY sk.tanggal_keluar DESC, sk.id DESC`,
      [start, end]
    );

    const [barangRows] = await pool.query(
      `SELECT
        b.id,
        b.nama_barang,
        b.kategori,
        b.satuan,
        b.stok_minimum,
        b.stok_saat_ini,
        s.nama_supplier
      FROM barang b
      LEFT JOIN supplier s ON b.supplier_id = s.id
      ORDER BY b.nama_barang ASC`
    );

    const masukMap = new Map();
    let totalUnitMasuk = 0;
    for (const row of stokMasuk) {
      const qty = Number(row.jumlah_masuk || 0);
      totalUnitMasuk += qty;
      masukMap.set(row.barang_id, (masukMap.get(row.barang_id) || 0) + qty);
    }

    const keluarMap = new Map();
    let totalUnitKeluar = 0;
    for (const row of stokKeluar) {
      const qty = Number(row.jumlah_keluar || 0);
      totalUnitKeluar += qty;
      keluarMap.set(row.barang_id, (keluarMap.get(row.barang_id) || 0) + qty);
    }

    let totalStokSaatIni = 0;
    let jumlahAman = 0;
    let jumlahMenipis = 0;
    let jumlahHabis = 0;

    const ketersediaanStok = barangRows.map((item) => {
      const status = tentukanStatusStok(item.stok_saat_ini, item.stok_minimum);
      const stokKini = Number(item.stok_saat_ini || 0);
      totalStokSaatIni += stokKini;
      if (status === 'Aman') jumlahAman += 1;
      else if (status === 'Menipis') jumlahMenipis += 1;
      else jumlahHabis += 1;

      return {
        ...item,
        total_masuk_periode: masukMap.get(item.id) || 0,
        total_keluar_periode: keluarMap.get(item.id) || 0,
        status,
      };
    });

    const perbandinganPerBarang = ketersediaanStok
      .filter((item) => item.total_masuk_periode > 0 || item.total_keluar_periode > 0)
      .map((item) => ({
        barang_id: item.id,
        nama_barang: item.nama_barang,
        satuan: item.satuan,
        total_masuk: item.total_masuk_periode,
        total_keluar: item.total_keluar_periode,
      }));

    res.json({
      periode: { start, end },
      ringkasan: {
        totalTransaksiMasuk: stokMasuk.length,
        totalUnitMasuk,
        totalTransaksiKeluar: stokKeluar.length,
        totalUnitKeluar,
        totalBarang: ketersediaanStok.length,
        totalStokSaatIni,
        jumlahAman,
        jumlahMenipis,
        jumlahHabis,
      },
      stokMasuk,
      stokKeluar,
      ketersediaanStok,
      perbandinganPerBarang,
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil data laporan inventori.', error: error.message });
  }
});

module.exports = router;

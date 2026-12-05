const express = require('express');
const pool = require('../config/db');
const { verifikasiToken } = require('../middleware/authMiddleware');

const router = express.Router();

function localDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(date, amount) {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

function shortDay(date) {
  return ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'][date.getDay()];
}

router.get('/', verifikasiToken, async (req, res) => {
  try {
    const today = new Date();
    const startMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const start7 = addDays(today, -6);
    const start8 = addDays(today, -7);
    const start28 = addDays(today, -27);

    const [monthIn] = await pool.query(
      'SELECT COALESCE(SUM(jumlah), 0) AS total FROM stok_masuk WHERE tanggal_masuk BETWEEN ? AND ?',
      [localDate(startMonth), localDate(today)]
    );
    const [monthOut] = await pool.query(
      'SELECT COALESCE(SUM(jumlah), 0) AS total FROM stok_keluar WHERE tanggal_keluar BETWEEN ? AND ?',
      [localDate(startMonth), localDate(today)]
    );
    const [barangCount] = await pool.query('SELECT COUNT(*) AS total FROM barang');
    const [attention] = await pool.query(
      'SELECT COUNT(*) AS total FROM barang WHERE stok_saat_ini <= stok_minimum'
    );

    const [dailyIn] = await pool.query(
      `SELECT tanggal_masuk AS tanggal, COALESCE(SUM(jumlah), 0) AS total
       FROM stok_masuk WHERE tanggal_masuk BETWEEN ? AND ?
       GROUP BY tanggal_masuk`,
      [localDate(start7), localDate(today)]
    );
    const [dailyOut] = await pool.query(
      `SELECT tanggal_keluar AS tanggal, COALESCE(SUM(jumlah), 0) AS total
       FROM stok_keluar WHERE tanggal_keluar BETWEEN ? AND ?
       GROUP BY tanggal_keluar`,
      [localDate(start7), localDate(today)]
    );

    const [weeklyIn] = await pool.query(
      `SELECT YEARWEEK(tanggal_masuk, 1) AS minggu, COALESCE(SUM(jumlah), 0) AS total
       FROM stok_masuk WHERE tanggal_masuk BETWEEN ? AND ?
       GROUP BY YEARWEEK(tanggal_masuk, 1) ORDER BY minggu`,
      [localDate(start28), localDate(today)]
    );
    const [weeklyOut] = await pool.query(
      `SELECT YEARWEEK(tanggal_keluar, 1) AS minggu, COALESCE(SUM(jumlah), 0) AS total
       FROM stok_keluar WHERE tanggal_keluar BETWEEN ? AND ?
       GROUP BY YEARWEEK(tanggal_keluar, 1) ORDER BY minggu`,
      [localDate(start28), localDate(today)]
    );

    const daily = Array.from({ length: 7 }, (_, index) => {
      const date = addDays(start7, index);
      const key = localDate(date);
      const incoming = dailyIn.find((row) => String(row.tanggal).slice(0, 10) === key);
      const outgoing = dailyOut.find((row) => String(row.tanggal).slice(0, 10) === key);
      return { tanggal: key, hari: shortDay(date), masuk: Number(incoming?.total || 0), keluar: Number(outgoing?.total || 0) };
    });

    const weekKeys = [...new Set([...weeklyIn.map((row) => String(row.minggu)), ...weeklyOut.map((row) => String(row.minggu))])];
    const mingguan = weekKeys.map((key, index) => ({
      label: `Minggu ${index + 1}`,
      masuk: Number(weeklyIn.find((row) => String(row.minggu) === key)?.total || 0),
      keluar: Number(weeklyOut.find((row) => String(row.minggu) === key)?.total || 0),
    }));

    res.json({
      ringkasan: {
        stokMasuk: Number(monthIn[0].total),
        stokKeluar: Number(monthOut[0].total),
        totalBarang: Number(barangCount[0].total),
        perluPerhatian: Number(attention[0].total),
      },
      harian: daily,
      mingguan,
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil ringkasan dashboard.', error: error.message });
  }
});

module.exports = router;

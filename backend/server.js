const express = require('express');
const cors = require('cors');
require('dotenv').config();

if (!process.env.JWT_SECRET) {
  console.error('ERROR: JWT_SECRET belum diatur di file backend/.env');
  process.exit(1);
}

const pool = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const barangRoutes = require('./routes/barangRoutes');
const supplierRoutes = require('./routes/supplierRoutes');
const stokMasukRoutes = require('./routes/stokMasukRoutes');
const stokKeluarRoutes = require('./routes/stokKeluarRoutes');
const laporanRoutes = require('./routes/laporanRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
  : null;

app.use(
  cors(
    allowedOrigins && allowedOrigins.length > 0
      ? { origin: allowedOrigins }
      : undefined
  )
);
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 + 1 AS hasil');
    res.json({ status: 'ok', database: 'Terhubung ke gudangku_db', test: rows[0].hasil });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Gagal terhubung ke MySQL', error: error.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/barang', barangRoutes);
app.use('/api/supplier', supplierRoutes);
app.use('/api/stok-masuk', stokMasukRoutes);
app.use('/api/stok-keluar', stokKeluarRoutes);
app.use('/api/laporan', laporanRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'Endpoint API tidak ditemukan.' });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Format JSON pada permintaan tidak valid.' });
  }
  res.status(500).json({ message: 'Terjadi kesalahan internal pada server.' });
});

app.listen(PORT, () => {
  console.log(`Server GudangKu berjalan di http://localhost:${PORT}`);
});

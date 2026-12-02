const jwt = require('jsonwebtoken');

const verifikasiToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : null;

  if (!token) {
    return res.status(401).json({ message: 'Akses ditolak. Silakan login terlebih dahulu.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // Berisi { id, nama, nama_usaha, email, role, owner_id }
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Sesi Anda telah berakhir atau token tidak valid. Silakan login kembali.' });
  }
};

const khususOwner = (req, res, next) => {
  if (!req.user || req.user.role !== 'owner') {
    return res.status(403).json({ message: 'Akses ditolak. Fitur ini hanya untuk Pemilik UMKM.' });
  }
  next();
};

module.exports = { verifikasiToken, khususOwner };

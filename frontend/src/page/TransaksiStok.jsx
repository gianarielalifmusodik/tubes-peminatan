import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { apiRequest, getStoredUser } from '../services/api';

const hariIni = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Mengubah tanggal (YYYY-MM-DD) menjadi format minggu ISO (YYYY-Www), misal "2026-W49"
function tanggalKeIsoWeek(dateStr) {
  const clean = String(dateStr || '').slice(0, 10);
  const parts = clean.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '';

  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date - yearStart) / 86400000 + 1) / 7);

  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function TransaksiStok() {
  const [user] = useState(() => getStoredUser());
  const [daftarBarang, setDaftarBarang] = useState([]);
  const [daftarSupplier, setDaftarSupplier] = useState([]);
  const [riwayatMasuk, setRiwayatMasuk] = useState([]);
  const [riwayatKeluar, setRiwayatKeluar] = useState([]);

  const [mingguDipilih, setMingguDipilih] = useState(() => tanggalKeIsoWeek(hariIni()));
  const [formAktif, setFormAktif] = useState(null); // 'masuk' | 'keluar' | null

  const [formMasuk, setFormMasuk] = useState({
    barang_id: '',
    supplier_id: '',
    jumlah_masuk: '',
    tanggal_masuk: hariIni(),
    keterangan: '',
  });

  const [formKeluar, setFormKeluar] = useState({
    barang_id: '',
    jumlah_keluar: '',
    tanggal_keluar: hariIni(),
    keterangan: '',
  });

  const [loading, setLoading] = useState(true);
  const [pesan, setPesan] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;

    let aktif = true;

    const muatSemuaData = async () => {
      setLoading(true);
      try {
        const [barangRes, supplierRes, masukRes, keluarRes] = await Promise.all([
          apiRequest('/barang', 'GET'),
          apiRequest('/supplier', 'GET'),
          apiRequest('/stok-masuk', 'GET'),
          apiRequest('/stok-keluar', 'GET'),
        ]);

        if (!aktif) return;

        setDaftarBarang(barangRes);
        setDaftarSupplier(supplierRes);
        setRiwayatMasuk(masukRes);
        setRiwayatKeluar(keluarRes);

        if (barangRes.length > 0) {
          const firstId = String(barangRes[0].id);
          setFormMasuk((prev) => ({ ...prev, barang_id: prev.barang_id || firstId }));
          setFormKeluar((prev) => ({ ...prev, barang_id: prev.barang_id || firstId }));
        }
      } catch (err) {
        if (aktif) {
          setError(err.message);
        }
      } finally {
        if (aktif) {
          setLoading(false);
        }
      }
    };

    muatSemuaData();

    return () => {
      aktif = false;
    };
  }, [user]);

  const refreshData = async () => {
    const [barangRes, masukRes, keluarRes] = await Promise.all([
      apiRequest('/barang', 'GET'),
      apiRequest('/stok-masuk', 'GET'),
      apiRequest('/stok-keluar', 'GET'),
    ]);
    setDaftarBarang(barangRes);
    setRiwayatMasuk(masukRes);
    setRiwayatKeluar(keluarRes);
  };

  const rekapanMingguan = useMemo(() => {
    const gabungan = [
      ...riwayatMasuk.map((item) => {
        const tgl = String(item.tanggal_masuk || '').slice(0, 10);
        return {
          key: `masuk-${item.id}`,
          jenis: 'masuk',
          labelJenis: 'Stok Masuk',
          tanggal: tgl,
          minggu: tanggalKeIsoWeek(tgl),
          nama_barang: item.nama_barang,
          satuan: item.satuan,
          jumlah: Number(item.jumlah_masuk),
          supplier: item.nama_supplier || '-',
          keterangan: item.keterangan || '-',
          pencatat: item.nama_pencatat || '-',
          sortOrder: item.id,
        };
      }),
      ...riwayatKeluar.map((item) => {
        const tgl = String(item.tanggal_keluar || '').slice(0, 10);
        return {
          key: `keluar-${item.id}`,
          jenis: 'keluar',
          labelJenis: 'Stok Keluar',
          tanggal: tgl,
          minggu: tanggalKeIsoWeek(tgl),
          nama_barang: item.nama_barang,
          satuan: item.satuan,
          jumlah: Number(item.jumlah_keluar),
          supplier: '-',
          keterangan: item.keterangan || '-',
          pencatat: item.nama_pencatat || '-',
          sortOrder: item.id,
        };
      }),
    ];

    const tersaring = mingguDipilih
      ? gabungan.filter((row) => row.minggu === mingguDipilih)
      : gabungan;

    return tersaring.sort((a, b) => {
      if (b.tanggal !== a.tanggal) return b.tanggal.localeCompare(a.tanggal);
      return b.sortOrder - a.sortOrder;
    });
  }, [riwayatMasuk, riwayatKeluar, mingguDipilih]);

  const ringkasanMinggu = useMemo(() => {
    return rekapanMingguan.reduce(
      (acc, row) => {
        if (row.jenis === 'masuk') acc.totalMasuk += row.jumlah;
        if (row.jenis === 'keluar') acc.totalKeluar += row.jumlah;
        acc.jumlahTransaksi += 1;
        return acc;
      },
      { totalMasuk: 0, totalKeluar: 0, jumlahTransaksi: 0 }
    );
  }, [rekapanMingguan]);

  const bukaForm = (jenis) => {
    setPesan('');
    setError('');
    setFormAktif((prev) => (prev === jenis ? null : jenis));
  };

  const handleSubmitMasuk = async (e) => {
    e.preventDefault();
    setPesan('');
    setError('');
    setSubmitting(true);

    try {
      const res = await apiRequest('/stok-masuk', 'POST', {
        barang_id: Number(formMasuk.barang_id),
        supplier_id: formMasuk.supplier_id ? Number(formMasuk.supplier_id) : null,
        jumlah_masuk: Number(formMasuk.jumlah_masuk),
        tanggal_masuk: formMasuk.tanggal_masuk,
        keterangan: formMasuk.keterangan,
      });

      setPesan(res.message);
      setMingguDipilih(tanggalKeIsoWeek(formMasuk.tanggal_masuk));
      setFormMasuk((prev) => ({
        ...prev,
        jumlah_masuk: '',
        keterangan: '',
      }));
      setFormAktif(null);
      await refreshData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitKeluar = async (e) => {
    e.preventDefault();
    setPesan('');
    setError('');
    setSubmitting(true);

    try {
      const res = await apiRequest('/stok-keluar', 'POST', {
        barang_id: Number(formKeluar.barang_id),
        jumlah_keluar: Number(formKeluar.jumlah_keluar),
        tanggal_keluar: formKeluar.tanggal_keluar,
        keterangan: formKeluar.keterangan,
      });

      setPesan(res.message);
      setMingguDipilih(tanggalKeIsoWeek(formKeluar.tanggal_keluar));
      setFormKeluar((prev) => ({
        ...prev,
        jumlah_keluar: '',
        keterangan: '',
      }));
      setFormAktif(null);
      await refreshData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) return null;

  const barangTerpilihKeluar = daftarBarang.find((b) => String(b.id) === String(formKeluar.barang_id));

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div>
          <h1 className="heading-gradient text-2xl font-extrabold">
            Rekapan Mingguan & Pencatatan Stok
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Pantau barang masuk dan keluar per minggu, lalu catat transaksi baru langsung di atas tabel.
          </p>
        </div>

        {/* Filter Minggu & Ringkasan */}
        <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="filter-minggu" className="text-sm font-semibold text-slate-700">
              Pilih Minggu:
            </label>
            <input
              id="filter-minggu"
              type="week"
              value={mingguDipilih}
              onChange={(e) => setMingguDipilih(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
            />
            {mingguDipilih && (
              <button
                type="button"
                onClick={() => setMingguDipilih('')}
                className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium transition-colors cursor-pointer"
              >
                Tampilkan Semua Minggu
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className="text-slate-700">
              Transaksi: <strong className="text-slate-900">{ringkasanMinggu.jumlahTransaksi}</strong>
            </span>
            <span className="text-teal-700">
              Total Masuk: <strong>+{ringkasanMinggu.totalMasuk}</strong>
            </span>
            <span className="text-amber-700">
              Total Keluar: <strong>-{ringkasanMinggu.totalKeluar}</strong>
            </span>
          </div>
        </section>

        {pesan && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 text-sm">
            {pesan}
          </div>
        )}
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {/* Form Stok Masuk */}
        {formAktif === 'masuk' && (
          <section className="rounded-xl border border-teal-200 bg-teal-50/70 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-teal-900">Catat Barang Masuk Baru</h2>
              <button
                type="button"
                onClick={() => setFormAktif(null)}
                className="px-3 py-1 rounded-md bg-white border border-teal-200 text-teal-800 text-xs font-medium hover:bg-teal-100 cursor-pointer"
              >
                Tutup
              </button>
            </div>

            {daftarBarang.length === 0 ? (
              <p className="text-sm text-slate-700">
                Belum ada data barang. Silakan tambahkan barang terlebih dahulu di menu{' '}
                <Link to="/barang" className="text-blue-800 font-semibold underline">
                  Data Barang
                </Link>
                .
              </p>
            ) : (
              <form onSubmit={handleSubmitMasuk} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Pilih Barang</label>
                  <select
                    value={formMasuk.barang_id}
                    onChange={(e) => setFormMasuk({ ...formMasuk, barang_id: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                  >
                    {daftarBarang.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.nama_barang} (Stok: {b.stok_saat_ini} {b.satuan})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Supplier (Opsional)</label>
                  <select
                    value={formMasuk.supplier_id}
                    onChange={(e) => setFormMasuk({ ...formMasuk, supplier_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                  >
                    <option value="">-- Tanpa Supplier --</option>
                    {daftarSupplier.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama_supplier}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Jumlah Masuk</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Contoh: 20"
                    value={formMasuk.jumlah_masuk}
                    onChange={(e) => setFormMasuk({ ...formMasuk, jumlah_masuk: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Masuk</label>
                  <input
                    type="date"
                    value={formMasuk.tanggal_masuk}
                    onChange={(e) => setFormMasuk({ ...formMasuk, tanggal_masuk: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-4">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Keterangan</label>
                  <input
                    type="text"
                    placeholder="Misalnya: Kulakan mingguan / PO #102"
                    value={formMasuk.keterangan}
                    onChange={(e) => setFormMasuk({ ...formMasuk, keterangan: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-4">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-semibold rounded-lg text-sm transition-colors cursor-pointer"
                  >
                    {submitting ? 'Menyimpan...' : 'Simpan Stok Masuk'}
                  </button>
                </div>
              </form>
            )}
          </section>
        )}

        {/* Form Stok Keluar */}
        {formAktif === 'keluar' && (
          <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-bold text-amber-900">Catat Barang Keluar</h2>
              <button
                type="button"
                onClick={() => setFormAktif(null)}
                className="px-3 py-1 rounded-md bg-white border border-amber-200 text-amber-900 text-xs font-medium hover:bg-amber-100 cursor-pointer"
              >
                Tutup
              </button>
            </div>

            {barangTerpilihKeluar && (
              <p className="text-xs text-amber-900 mb-4">
                Stok tersedia untuk <strong>{barangTerpilihKeluar.nama_barang}</strong>:{' '}
                <strong>
                  {barangTerpilihKeluar.stok_saat_ini} {barangTerpilihKeluar.satuan}
                </strong>
              </p>
            )}

            {daftarBarang.length === 0 ? (
              <p className="text-sm text-slate-700">
                Belum ada data barang. Silakan tambahkan barang terlebih dahulu di menu{' '}
                <Link to="/barang" className="text-blue-800 font-semibold underline">
                  Data Barang
                </Link>
                .
              </p>
            ) : (
              <form onSubmit={handleSubmitKeluar} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Pilih Barang</label>
                  <select
                    value={formKeluar.barang_id}
                    onChange={(e) => setFormKeluar({ ...formKeluar, barang_id: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-600"
                  >
                    {daftarBarang.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.nama_barang} (Stok: {b.stok_saat_ini} {b.satuan})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Jumlah Keluar</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Contoh: 5"
                    value={formKeluar.jumlah_keluar}
                    onChange={(e) => setFormKeluar({ ...formKeluar, jumlah_keluar: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Keluar</label>
                  <input
                    type="date"
                    value={formKeluar.tanggal_keluar}
                    onChange={(e) => setFormKeluar({ ...formKeluar, tanggal_keluar: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-600"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Keterangan</label>
                  <input
                    type="text"
                    placeholder="Misalnya: Penjualan toko / pengambilan produksi"
                    value={formKeluar.keterangan}
                    onChange={(e) => setFormKeluar({ ...formKeluar, keterangan: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-600"
                  />
                </div>

                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 bg-amber-700 hover:bg-amber-800 disabled:opacity-60 text-white font-semibold rounded-lg text-sm transition-colors cursor-pointer"
                  >
                    {submitting ? 'Memvalidasi...' : 'Simpan Stok Keluar'}
                  </button>
                </div>
              </form>
            )}
          </section>
        )}

        {/* Tabel Rekapan Mingguan + Tombol Aksi di Pojok Kanan Atas Tabel */}
        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">
              Laporan Barang Masuk & Keluar{' '}
              <span className="text-sm font-medium text-slate-500">
                {mingguDipilih ? `(${mingguDipilih})` : '(Semua Minggu)'}
              </span>
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => bukaForm('masuk')}
                className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-lg text-sm transition-colors cursor-pointer"
              >
                + Catat Stok Masuk
              </button>
              <button
                type="button"
                onClick={() => bukaForm('keluar')}
                className="px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white font-semibold rounded-lg text-sm transition-colors cursor-pointer"
              >
                - Catat Stok Keluar
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Tanggal</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Jenis</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Nama Barang</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Supplier</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Jumlah</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Keterangan</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Dicatat Oleh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-6 text-center text-slate-500">
                      Memuat riwayat transaksi...
                    </td>
                  </tr>
                ) : rekapanMingguan.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-6 text-center text-slate-500">
                      Belum ada catatan barang masuk maupun keluar pada periode ini.
                    </td>
                  </tr>
                ) : (
                  rekapanMingguan.map((row) => (
                    <tr key={row.key} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{row.tanggal}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            row.jenis === 'masuk'
                              ? 'bg-teal-100 text-teal-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {row.labelJenis}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{row.nama_barang}</td>
                      <td className="px-4 py-3 text-slate-600">{row.supplier}</td>
                      <td
                        className={`px-4 py-3 font-bold whitespace-nowrap ${
                          row.jenis === 'masuk' ? 'text-teal-700' : 'text-amber-700'
                        }`}
                      >
                        {row.jenis === 'masuk' ? `+${row.jumlah}` : `-${row.jumlah}`} {row.satuan}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{row.keterangan}</td>
                      <td className="px-4 py-3 text-slate-700">{row.pencatat}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

export default TransaksiStok;

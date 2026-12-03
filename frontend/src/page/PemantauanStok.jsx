import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { apiRequest, getStoredUser } from '../services/api';

function tentukanStatusStok(stokSaatIni, stokMinimum) {
  const stok = Number(stokSaatIni ?? 0);
  const min = Number(stokMinimum ?? 0);

  if (stok <= 0) {
    return {
      key: 'habis',
      label: 'Habis',
      badgeClass: 'bg-red-100 text-red-800 border-red-300',
    };
  }

  if (stok <= min) {
    return {
      key: 'menipis',
      label: 'Menipis',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    };
  }

  return {
    key: 'aman',
    label: 'Aman',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  };
}

function PemantauanStok() {
  const [user] = useState(() => getStoredUser());
  const [daftarBarang, setDaftarBarang] = useState([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('semua');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;

    let aktif = true;

    const muatStok = async () => {
      setLoading(true);
      setError('');
      try {
        const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
        const data = await apiRequest(`/barang${query}`, 'GET');
        if (aktif) {
          setDaftarBarang(data);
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

    muatStok();

    return () => {
      aktif = false;
    };
  }, [user, search]);

  const barangDenganStatus = useMemo(() => {
    return daftarBarang.map((item) => ({
      ...item,
      statusInfo: tentukanStatusStok(item.stok_saat_ini, item.stok_minimum),
    }));
  }, [daftarBarang]);

  const ringkasan = useMemo(() => {
    return barangDenganStatus.reduce(
      (acc, item) => {
        acc.total += 1;
        acc[item.statusInfo.key] += 1;
        return acc;
      },
      { total: 0, aman: 0, menipis: 0, habis: 0 }
    );
  }, [barangDenganStatus]);

  const barangTersaring = useMemo(() => {
    if (filterStatus === 'semua') return barangDenganStatus;
    return barangDenganStatus.filter((item) => item.statusInfo.key === filterStatus);
  }, [barangDenganStatus, filterStatus]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="heading-gradient text-2xl font-extrabold">Pemantauan Stok Real-time</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Pantau status ketersediaan barang (Aman, Menipis, Habis) berdasarkan stok minimum.
            </p>
          </div>

          <Link
            to="/transaksi-stok"
            className="inline-flex items-center justify-center px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            Catat Stok Masuk / Keluar
          </Link>
        </div>

        {/* Kartu Ringkasan Status Real-time */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => setFilterStatus('semua')}
            className={`text-left p-4 rounded-xl bg-white border transition-all cursor-pointer ${
              filterStatus === 'semua'
                ? 'border-blue-900 ring-2 ring-blue-900/20'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="text-xs font-medium text-slate-500">Total Jenis Barang</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{ringkasan.total}</div>
          </button>

          <button
            type="button"
            onClick={() => setFilterStatus('aman')}
            className={`text-left p-4 rounded-xl bg-emerald-50 border transition-all cursor-pointer ${
              filterStatus === 'aman'
                ? 'border-emerald-700 ring-2 ring-emerald-700/20'
                : 'border-emerald-200 hover:border-emerald-300'
            }`}
          >
            <div className="text-xs font-medium text-emerald-700">Stok Aman</div>
            <div className="text-2xl font-bold text-emerald-800 mt-1">{ringkasan.aman}</div>
          </button>

          <button
            type="button"
            onClick={() => setFilterStatus('menipis')}
            className={`text-left p-4 rounded-xl bg-amber-50 border transition-all cursor-pointer ${
              filterStatus === 'menipis'
                ? 'border-amber-700 ring-2 ring-amber-700/20'
                : 'border-amber-200 hover:border-amber-300'
            }`}
          >
            <div className="text-xs font-medium text-amber-800">Stok Menipis</div>
            <div className="text-2xl font-bold text-amber-900 mt-1">{ringkasan.menipis}</div>
          </button>

          <button
            type="button"
            onClick={() => setFilterStatus('habis')}
            className={`text-left p-4 rounded-xl bg-red-50 border transition-all cursor-pointer ${
              filterStatus === 'habis'
                ? 'border-red-700 ring-2 ring-red-700/20'
                : 'border-red-200 hover:border-red-300'
            }`}
          >
            <div className="text-xs font-medium text-red-700">Stok Habis</div>
            <div className="text-2xl font-bold text-red-800 mt-1">{ringkasan.habis}</div>
          </button>
        </section>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {/* Pencarian, Filter Status & Tabel */}
        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_200px] gap-3">
            <input
              type="text"
              placeholder="Cari nama barang, kategori, satuan, atau supplier..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
            />

            <select
              aria-label="Filter status stok"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
            >
              <option value="semua">Semua Status</option>
              <option value="aman">Aman</option>
              <option value="menipis">Menipis</option>
              <option value="habis">Habis</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Nama Barang</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Kategori</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Asal Supplier</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Stok Minimum</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Stok Saat Ini</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="px-4 py-6 text-center text-slate-500">
                      Memuat data stok real-time...
                    </td>
                  </tr>
                ) : barangTersaring.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-4 py-6 text-center text-slate-500">
                      Tidak ada data barang yang sesuai dengan pencarian atau filter status.
                    </td>
                  </tr>
                ) : (
                  barangTersaring.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-900">{item.nama_barang}</td>
                      <td className="px-4 py-3 text-slate-600">{item.kategori}</td>
                      <td className="px-4 py-3 text-slate-600">{item.nama_supplier || '-'}</td>
                      <td className="px-4 py-3 text-slate-700">
                        {item.stok_minimum} {item.satuan}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {item.stok_saat_ini} {item.satuan}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${item.statusInfo.badgeClass}`}
                        >
                          {item.statusInfo.label}
                        </span>
                      </td>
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

export default PemantauanStok;

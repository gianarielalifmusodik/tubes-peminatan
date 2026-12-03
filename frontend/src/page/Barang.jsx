import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { apiRequest, getStoredUser } from '../services/api';

const formBarangKosong = {
  nama_barang: '',
  kategori: '',
  satuan: '',
  supplier_id: '',
  stok_minimum: 0,
  stok_saat_ini: 0,
};

function Barang() {
  const [user] = useState(() => getStoredUser());
  const [daftarBarang, setDaftarBarang] = useState([]);
  const [daftarSupplier, setDaftarSupplier] = useState([]);
  const [search, setSearch] = useState('');
  const [formBarang, setFormBarang] = useState(formBarangKosong);
  const [editBarangId, setEditBarangId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pesan, setPesan] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;

    let aktif = true;

    const ambilData = async () => {
      setLoading(true);
      try {
        const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
        const [barangRes, supplierRes] = await Promise.all([
          apiRequest(`/barang${query}`, 'GET'),
          apiRequest('/supplier', 'GET'),
        ]);

        if (aktif) {
          setDaftarBarang(barangRes);
          setDaftarSupplier(supplierRes);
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

    ambilData();

    return () => {
      aktif = false;
    };
  }, [user, search]);

  const muatUlangBarang = async (keyword = search) => {
    const query = keyword.trim() ? `?search=${encodeURIComponent(keyword.trim())}` : '';
    const barangRes = await apiRequest(`/barang${query}`, 'GET');
    setDaftarBarang(barangRes);
  };

  const handleSubmitBarang = async (e) => {
    e.preventDefault();
    setPesan('');
    setError('');

    const payload = {
      ...formBarang,
      supplier_id: formBarang.supplier_id ? Number(formBarang.supplier_id) : null,
      stok_minimum: Number(formBarang.stok_minimum),
      stok_saat_ini: Number(formBarang.stok_saat_ini),
    };

    try {
      if (editBarangId) {
        const res = await apiRequest(`/barang/${editBarangId}`, 'PUT', payload);
        setPesan(res.message);
      } else {
        const res = await apiRequest('/barang', 'POST', payload);
        setPesan(res.message);
      }

      setFormBarang(formBarangKosong);
      setEditBarangId(null);
      await muatUlangBarang();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEditBarang = (item) => {
    setPesan('');
    setError('');
    setEditBarangId(item.id);
    setFormBarang({
      nama_barang: item.nama_barang,
      kategori: item.kategori,
      satuan: item.satuan,
      supplier_id: item.supplier_id ? String(item.supplier_id) : '',
      stok_minimum: item.stok_minimum,
      stok_saat_ini: item.stok_saat_ini,
    });
  };

  const handleBatalEditBarang = () => {
    setEditBarangId(null);
    setFormBarang(formBarangKosong);
  };

  const handleHapusBarang = async (id, nama) => {
    const yakin = window.confirm(`Yakin ingin menghapus barang "${nama}"?`);
    if (!yakin) return;

    setPesan('');
    setError('');

    try {
      const res = await apiRequest(`/barang/${id}`, 'DELETE');
      setPesan(res.message);
      if (editBarangId === id) {
        handleBatalEditBarang();
      }
      await muatUlangBarang();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!user) return null;

  const isOwner = user.role === 'owner';

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="heading-gradient text-2xl font-extrabold">Manajemen Data Barang</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              {isOwner
                ? 'Kelola katalog barang inventori beserta asal supplier.'
                : 'Lihat dan cari daftar barang serta ketersediaan stok.'}
            </p>
          </div>
          <Link
            to="/supplier"
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-sm font-medium transition-colors"
          >
            Buka Data Supplier →
          </Link>
        </div>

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

        {/* Form Tambah / Edit Barang (Khusus Owner) */}
        {isOwner && (
          <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              {editBarangId ? 'Edit Data Barang' : 'Tambah Barang Baru'}
            </h2>

            <form onSubmit={handleSubmitBarang} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nama Barang</label>
                <input
                  type="text"
                  placeholder="Contoh: Beras Premium"
                  value={formBarang.nama_barang}
                  onChange={(e) => setFormBarang({ ...formBarang, nama_barang: e.target.value })}
                  required
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Kategori</label>
                <input
                  type="text"
                  placeholder="Contoh: Bahan Pokok"
                  value={formBarang.kategori}
                  onChange={(e) => setFormBarang({ ...formBarang, kategori: e.target.value })}
                  required
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Satuan</label>
                <input
                  type="text"
                  placeholder="Contoh: kg, pcs, box"
                  value={formBarang.satuan}
                  onChange={(e) => setFormBarang({ ...formBarang, satuan: e.target.value })}
                  required
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Asal Supplier (Opsional)
                </label>
                <select
                  value={formBarang.supplier_id}
                  onChange={(e) => setFormBarang({ ...formBarang, supplier_id: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
                >
                  <option value="">-- Pilih Asal Supplier --</option>
                  {daftarSupplier.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama_supplier}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Stok Minimum</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={formBarang.stok_minimum}
                  onChange={(e) => setFormBarang({ ...formBarang, stok_minimum: e.target.value })}
                  required
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Stok Saat Ini</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={formBarang.stok_saat_ini}
                  onChange={(e) => setFormBarang({ ...formBarang, stok_saat_ini: e.target.value })}
                  required
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-3 pt-1">
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-semibold rounded-lg text-sm transition-colors cursor-pointer"
                >
                  {editBarangId ? 'Simpan Perubahan' : '+ Simpan Barang'}
                </button>
                {editBarangId && (
                  <button
                    type="button"
                    onClick={handleBatalEditBarang}
                    className="px-4 py-2.5 bg-slate-500 hover:bg-slate-600 text-white font-medium rounded-lg text-sm transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>
          </section>
        )}

        {/* Pencarian & Tabel Barang */}
        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <input
            type="text"
            placeholder="Cari berdasarkan nama barang, kategori, satuan, atau nama supplier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
          />

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Nama Barang</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Kategori</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Satuan</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Asal Supplier</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Stok Min</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Stok Saat Ini</th>
                  {isOwner && (
                    <th className="px-4 py-3 font-semibold border-b border-slate-200 text-right">Aksi</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={isOwner ? 7 : 6} className="px-4 py-6 text-center text-slate-500">
                      Memuat data barang...
                    </td>
                  </tr>
                ) : daftarBarang.length === 0 ? (
                  <tr>
                    <td colSpan={isOwner ? 7 : 6} className="px-4 py-6 text-center text-slate-500">
                      Tidak ada data barang ditemukan.
                    </td>
                  </tr>
                ) : (
                  daftarBarang.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-900">{item.nama_barang}</td>
                      <td className="px-4 py-3 text-slate-600">{item.kategori}</td>
                      <td className="px-4 py-3 text-slate-600">{item.satuan}</td>
                      <td className="px-4 py-3">
                        {item.nama_supplier ? (
                          <div>
                            <div className="font-medium text-slate-800">{item.nama_supplier}</div>
                            <div className="text-xs text-slate-500">
                              {item.kontak_person} ({item.no_telepon})
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">- Belum diatur -</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{item.stok_minimum}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{item.stok_saat_ini}</td>
                      {isOwner && (
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => handleEditBarang(item)}
                            className="px-3 py-1 bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium rounded-md transition-colors cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleHapusBarang(item.id, item.nama_barang)}
                            className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-md transition-colors cursor-pointer"
                          >
                            Hapus
                          </button>
                        </td>
                      )}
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

export default Barang;

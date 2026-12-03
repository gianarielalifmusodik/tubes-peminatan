import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { apiRequest, getStoredUser } from '../services/api';

const formKosong = {
  nama_supplier: '',
  alamat: '',
  no_telepon: '',
  kontak_person: '',
};

function Supplier() {
  const [user] = useState(() => getStoredUser());
  const [daftarSupplier, setDaftarSupplier] = useState([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(formKosong);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pesan, setPesan] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;

    let aktif = true;

    const ambilSupplier = async () => {
      setLoading(true);
      try {
        const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
        const data = await apiRequest(`/supplier${query}`, 'GET');
        if (aktif) {
          setDaftarSupplier(data);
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

    ambilSupplier();

    return () => {
      aktif = false;
    };
  }, [user, search]);

  const muatUlangSupplier = async (keyword = search) => {
    const query = keyword.trim() ? `?search=${encodeURIComponent(keyword.trim())}` : '';
    const data = await apiRequest(`/supplier${query}`, 'GET');
    setDaftarSupplier(data);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setPesan('');
    setError('');

    try {
      if (editId) {
        const res = await apiRequest(`/supplier/${editId}`, 'PUT', form);
        setPesan(res.message);
      } else {
        const res = await apiRequest('/supplier', 'POST', form);
        setPesan(res.message);
      }

      setForm(formKosong);
      setEditId(null);
      await muatUlangSupplier();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (item) => {
    setPesan('');
    setError('');
    setEditId(item.id);
    setForm({
      nama_supplier: item.nama_supplier,
      alamat: item.alamat,
      no_telepon: item.no_telepon,
      kontak_person: item.kontak_person,
    });
  };

  const handleBatalEdit = () => {
    setEditId(null);
    setForm(formKosong);
  };

  const handleHapus = async (id, nama) => {
    const yakin = window.confirm(`Yakin ingin menghapus supplier "${nama}"?`);
    if (!yakin) return;

    setPesan('');
    setError('');

    try {
      const res = await apiRequest(`/supplier/${id}`, 'DELETE');
      setPesan(res.message);
      if (editId === id) {
        handleBatalEdit();
      }
      await muatUlangSupplier();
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
            <h1 className="heading-gradient text-2xl font-extrabold">Manajemen Data Supplier</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              {isOwner
                ? 'Kelola pemasok barang, kontak person, nomor telepon, dan alamat.'
                : 'Lihat dan cari informasi pemasok barang.'}
            </p>
          </div>
          <Link
            to="/barang"
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-sm font-medium transition-colors"
          >
            Buka Data Barang →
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

        {/* Form Tambah / Edit Supplier (Khusus Owner) */}
        {isOwner && (
          <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              {editId ? 'Edit Data Supplier' : 'Tambah Supplier Baru'}
            </h2>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nama Supplier</label>
                <input
                  type="text"
                  placeholder="Contoh: PT Sumber Makmur"
                  value={form.nama_supplier}
                  onChange={(e) => setForm({ ...form, nama_supplier: e.target.value })}
                  required
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Kontak Person (PIC)</label>
                <input
                  type="text"
                  placeholder="Nama PIC"
                  value={form.kontak_person}
                  onChange={(e) => setForm({ ...form, kontak_person: e.target.value })}
                  required
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">No. Telepon / WA</label>
                <input
                  type="text"
                  placeholder="08xxxxxxxxxx"
                  value={form.no_telepon}
                  onChange={(e) => setForm({ ...form, no_telepon: e.target.value })}
                  required
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Alamat Supplier</label>
                <input
                  type="text"
                  placeholder="Alamat lengkap"
                  value={form.alamat}
                  onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                  required
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4 flex items-center gap-3 pt-1">
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-semibold rounded-lg text-sm transition-colors cursor-pointer"
                >
                  {editId ? 'Simpan Perubahan' : '+ Simpan Supplier'}
                </button>
                {editId && (
                  <button
                    type="button"
                    onClick={handleBatalEdit}
                    className="px-4 py-2.5 bg-slate-500 hover:bg-slate-600 text-white font-medium rounded-lg text-sm transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>
          </section>
        )}

        {/* Pencarian & Tabel Supplier */}
        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <input
            type="text"
            placeholder="Cari supplier berdasarkan nama, kontak person, telepon, atau alamat..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
          />

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Nama Supplier</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Kontak Person</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">No. Telepon</th>
                  <th className="px-4 py-3 font-semibold border-b border-slate-200">Alamat</th>
                  {isOwner && (
                    <th className="px-4 py-3 font-semibold border-b border-slate-200 text-right">Aksi</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={isOwner ? 5 : 4} className="px-4 py-6 text-center text-slate-500">
                      Memuat data supplier...
                    </td>
                  </tr>
                ) : daftarSupplier.length === 0 ? (
                  <tr>
                    <td colSpan={isOwner ? 5 : 4} className="px-4 py-6 text-center text-slate-500">
                      Tidak ada data supplier ditemukan.
                    </td>
                  </tr>
                ) : (
                  daftarSupplier.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-900">{item.nama_supplier}</td>
                      <td className="px-4 py-3 text-slate-700">{item.kontak_person}</td>
                      <td className="px-4 py-3 text-slate-700">{item.no_telepon}</td>
                      <td className="px-4 py-3 text-slate-600">{item.alamat}</td>
                      {isOwner && (
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => handleEdit(item)}
                            className="px-3 py-1 bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium rounded-md transition-colors cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleHapus(item.id, item.nama_supplier)}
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

export default Supplier;

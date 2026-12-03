import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { apiRequest, getStoredUser } from '../services/api';

function Dashboard() {
  const [user] = useState(() => getStoredUser());
  const [daftarStaf, setDaftarStaf] = useState([]);
  const [formStaf, setFormStaf] = useState({ nama: '', email: '', password: '' });
  const [pesan, setPesan] = useState('');
  const [error, setError] = useState('');
  const [loadingStaf, setLoadingStaf] = useState(false);

  useEffect(() => {
    if (!user || user.role !== 'owner') {
      return;
    }

    let aktif = true;

    const ambilStaf = async () => {
      setLoadingStaf(true);
      try {
        const data = await apiRequest('/auth/staf', 'GET');
        if (aktif) {
          setDaftarStaf(data);
        }
      } catch (err) {
        if (aktif) {
          setError(err.message);
        }
      } finally {
        if (aktif) {
          setLoadingStaf(false);
        }
      }
    };

    ambilStaf();

    return () => {
      aktif = false;
    };
  }, [user]);

  const muatUlangStaf = async () => {
    const dataTerbaru = await apiRequest('/auth/staf', 'GET');
    setDaftarStaf(dataTerbaru);
  };

  const handleTambahStaf = async (e) => {
    e.preventDefault();
    setPesan('');
    setError('');

    if (formStaf.password.length < 6) {
      setError('Password staf minimal terdiri dari 6 karakter.');
      return;
    }

    try {
      const res = await apiRequest('/auth/staf', 'POST', formStaf);
      setPesan(res.message);
      setFormStaf({ nama: '', email: '', password: '' });
      await muatUlangStaf();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleHapusStaf = async (id, nama) => {
    const yakin = window.confirm(`Yakin ingin menghapus akun staf "${nama}"?`);
    if (!yakin) return;

    setPesan('');
    setError('');

    try {
      const res = await apiRequest(`/auth/staf/${id}`, 'DELETE');
      setPesan(res.message);
      await muatUlangStaf();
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
        {/* Sambutan */}
        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h1 className="heading-gradient text-2xl font-extrabold">
            Dashboard {user.nama_usaha ? `— ${user.nama_usaha}` : 'GudangKu'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Selamat datang, <span className="font-semibold text-slate-800">{user.nama}</span>. Anda masuk sebagai{' '}
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-900">
              {isOwner ? 'Pemilik UMKM' : 'Staf Gudang'}
            </span>
          </p>
        </section>

        {/* Menu Cepat */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          <Link
            to="/barang"
            className="bg-white hover:bg-blue-50/50 border border-slate-200 hover:border-blue-300 rounded-xl p-5 shadow-sm transition-all flex flex-col justify-between"
          >
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-blue-800">Master Data</div>
              <h2 className="text-lg font-bold text-slate-900 mt-1">Data Barang</h2>
              <p className="text-sm text-slate-600 mt-1">
                {isOwner ? 'Tambah, ubah, hapus, dan cari katalog barang.' : 'Lihat dan cari daftar stok barang.'}
              </p>
            </div>
            <span className="text-sm font-semibold text-blue-800 mt-4">Buka modul →</span>
          </Link>

          <Link
            to="/supplier"
            className="bg-white hover:bg-blue-50/50 border border-slate-200 hover:border-blue-300 rounded-xl p-5 shadow-sm transition-all flex flex-col justify-between"
          >
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-600">Master Data</div>
              <h2 className="text-lg font-bold text-slate-900 mt-1">Data Supplier</h2>
              <p className="text-sm text-slate-600 mt-1">
                {isOwner ? 'Kelola pemasok, kontak person, dan alamat.' : 'Lihat dan cari daftar pemasok barang.'}
              </p>
            </div>
            <span className="text-sm font-semibold text-blue-800 mt-4">Buka modul →</span>
          </Link>

          <Link
            to="/transaksi-stok"
            className="bg-white hover:bg-teal-50/50 border border-slate-200 hover:border-teal-300 rounded-xl p-5 shadow-sm transition-all flex flex-col justify-between"
          >
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-teal-700">Operasional</div>
              <h2 className="text-lg font-bold text-slate-900 mt-1">Transaksi Stok</h2>
              <p className="text-sm text-slate-600 mt-1">
                Rekapan mingguan serta pencatatan stok masuk & keluar.
              </p>
            </div>
            <span className="text-sm font-semibold text-teal-700 mt-4">Buka modul →</span>
          </Link>

          <Link
            to="/pemantauan-stok"
            className="bg-white hover:bg-indigo-50/50 border border-slate-200 hover:border-indigo-300 rounded-xl p-5 shadow-sm transition-all flex flex-col justify-between"
          >
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-700">Monitoring</div>
              <h2 className="text-lg font-bold text-slate-900 mt-1">Pemantauan Stok</h2>
              <p className="text-sm text-slate-600 mt-1">
                Pantau status ketersediaan barang (Aman, Menipis, Habis).
              </p>
            </div>
            <span className="text-sm font-semibold text-indigo-700 mt-4">Buka modul →</span>
          </Link>

          {isOwner && (
            <Link
              to="/laporan"
              className="bg-white hover:bg-slate-100 border border-slate-200 hover:border-slate-400 rounded-xl p-5 shadow-sm transition-all flex flex-col justify-between"
            >
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-700">Analitik</div>
                <h2 className="text-lg font-bold text-slate-900 mt-1">Laporan Inventori</h2>
                <p className="text-sm text-slate-600 mt-1">
                  Grafik Chart.js serta unduh laporan PDF & Excel.
                </p>
              </div>
              <span className="text-sm font-semibold text-blue-900 mt-4">Buka modul →</span>
            </Link>
          )}
        </section>

        {/* Ringkasan Hak Akses */}
        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-3">
            Hak Akses Tersedia untuk Peran Anda
          </h2>
          {isOwner ? (
            <ul className="list-disc list-inside space-y-1.5 text-sm text-slate-700">
              <li>Manajemen Akun Staf Gudang (Tambah, lihat, dan kelola akun staf di bawah)</li>
              <li>Manajemen Data Barang (Tambah, ubah, hapus, dan cari)</li>
              <li>Manajemen Data Supplier (Tambah, ubah, hapus, dan cari)</li>
              <li>Rekapan Mingguan & Pencatatan Stok Masuk / Stok Keluar</li>
              <li>Pemantauan Stok Real-time (Aman / Menipis / Habis)</li>
              <li>Laporan Inventori dengan grafik Chart.js serta ekspor PDF & Excel</li>
            </ul>
          ) : (
            <ul className="list-disc list-inside space-y-1.5 text-sm text-slate-700">
              <li>Melihat dan mencari Data Barang beserta asal supplier</li>
              <li>Melihat dan mencari Data Supplier</li>
              <li>Melihat Rekapan Mingguan dan mencatat Transaksi Stok Masuk & Stok Keluar</li>
              <li>Memantau status ketersediaan stok secara real-time (Aman / Menipis / Habis)</li>
            </ul>
          )}
        </section>

        {/* Manajemen Akun Staf (Khusus Owner) */}
        {isOwner && (
          <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Manajemen Akun Staf Gudang</h2>
              <p className="text-sm text-slate-600">
                Buat akun untuk staf gudang toko Anda agar dapat mencatat transaksi stok.
              </p>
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

            <form onSubmit={handleTambahStaf} className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                type="text"
                placeholder="Nama Staf"
                value={formStaf.nama}
                onChange={(e) => setFormStaf({ ...formStaf, nama: e.target.value })}
                required
                className="px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
              />
              <input
                type="email"
                placeholder="Email Staf"
                value={formStaf.email}
                onChange={(e) => setFormStaf({ ...formStaf, email: e.target.value })}
                required
                className="px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
              />
              <input
                type="password"
                placeholder="Password Staf (min. 6 karakter)"
                value={formStaf.password}
                onChange={(e) => setFormStaf({ ...formStaf, password: e.target.value })}
                minLength={6}
                required
                className="px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
              />
              <button
                type="submit"
                className="px-4 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-semibold rounded-lg text-sm transition-colors cursor-pointer"
              >
                + Tambah Staf
              </button>
            </form>

            <div>
              <h3 className="text-sm font-semibold text-slate-800 mb-2">Daftar Akun Staf Gudang</h3>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-100 text-slate-700">
                    <tr>
                      <th className="px-4 py-3 font-semibold border-b border-slate-200">Nama</th>
                      <th className="px-4 py-3 font-semibold border-b border-slate-200">Email</th>
                      <th className="px-4 py-3 font-semibold border-b border-slate-200">Peran</th>
                      <th className="px-4 py-3 font-semibold border-b border-slate-200 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {loadingStaf ? (
                      <tr>
                        <td colSpan="4" className="px-4 py-4 text-center text-slate-500">
                          Memuat data staf...
                        </td>
                      </tr>
                    ) : daftarStaf.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="px-4 py-4 text-center text-slate-500">
                          Belum ada akun staf gudang.
                        </td>
                      </tr>
                    ) : (
                      daftarStaf.map((staf) => (
                        <tr key={staf.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium text-slate-900">{staf.nama}</td>
                          <td className="px-4 py-3 text-slate-600">{staf.email}</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                              Staf Gudang
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleHapusStaf(staf.id, staf.nama)}
                              className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-md transition-colors cursor-pointer"
                            >
                              Hapus
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default Dashboard;

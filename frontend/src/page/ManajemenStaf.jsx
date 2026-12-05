import { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import { apiRequest, getStoredUser } from '../services/api';

const formKosong = { nama: '', email: '', password: '' };

function ManajemenStaf() {
  const [user] = useState(() => getStoredUser());
  const [daftarStaf, setDaftarStaf] = useState([]);
  const [form, setForm] = useState(formKosong);
  const [formTerbuka, setFormTerbuka] = useState(false);
  const [loading, setLoading] = useState(true);
  const [menyimpan, setMenyimpan] = useState(false);
  const [pesan, setPesan] = useState('');
  const [error, setError] = useState('');

  const muatStaf = async () => {
    const data = await apiRequest('/auth/staf', 'GET');
    setDaftarStaf(data);
  };

  useEffect(() => {
    if (!user || user.role !== 'owner') return;

    let aktif = true;
    const ambilData = async () => {
      try {
        await muatStaf();
      } catch (err) {
        if (aktif) setError(err.message);
      } finally {
        if (aktif) setLoading(false);
      }
    };

    ambilData();
    return () => { aktif = false; };
  }, [user]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setPesan('');

    if (form.password.length < 6) {
      setError('Password staf minimal terdiri dari 6 karakter.');
      return;
    }

    setMenyimpan(true);
    try {
      const response = await apiRequest('/auth/staf', 'POST', form);
      setPesan(response.message);
      setForm(formKosong);
      setFormTerbuka(false);
      await muatStaf();
    } catch (err) {
      setError(err.message);
    } finally {
      setMenyimpan(false);
    }
  };

  const handleHapus = async (id, nama) => {
    if (!window.confirm(`Yakin ingin menghapus akun staf "${nama}"?`)) return;

    setError('');
    setPesan('');
    try {
      const response = await apiRequest(`/auth/staf/${id}`, 'DELETE');
      setPesan(response.message);
      await muatStaf();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!user || user.role !== 'owner') return null;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Pengaturan toko</p>
            <h1 className="heading-gradient text-2xl font-extrabold sm:text-3xl">Manajemen Staf</h1>
            <p className="mt-1 text-sm text-slate-600">Kelola akun staf yang dapat mengoperasikan gudang.</p>
          </div>
          <button
            type="button"
            onClick={() => { setFormTerbuka((value) => !value); setError(''); setPesan(''); }}
            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
          >
            {formTerbuka ? 'Tutup Form' : '+ Tambah Staf'}
          </button>
        </div>

        {pesan && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{pesan}</div>}
        {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        {formTerbuka && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-slate-900">Tambah akun staf</h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <input className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20" placeholder="Nama staf" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} required />
              <input className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20" type="email" placeholder="Email staf" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              <input className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20" type="password" placeholder="Password minimal 6 karakter" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} minLength={6} required />
              <button disabled={menyimpan} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">{menyimpan ? 'Menyimpan...' : 'Simpan Staf'}</button>
            </form>
          </section>
        )}

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-bold text-slate-900">Daftar staf gudang</h2>
            <p className="mt-0.5 text-xs text-slate-500">{daftarStaf.length} akun staf terdaftar</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="border-b border-r border-slate-200 px-5 py-3 font-bold">Nama</th>
                  <th className="border-b border-r border-slate-200 px-5 py-3 font-bold">Email</th>
                  <th className="border-b border-r border-slate-200 px-5 py-3 font-bold">Peran</th>
                  <th className="border-b border-slate-200 px-5 py-3 text-right font-bold">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="4" className="px-5 py-10 text-center text-slate-500">Memuat data staf...</td></tr>
                ) : daftarStaf.length === 0 ? (
                  <tr><td colSpan="4" className="px-5 py-10 text-center text-slate-500">Belum ada akun staf.</td></tr>
                ) : daftarStaf.map((staf) => (
                  <tr key={staf.id} className="hover:bg-emerald-50/40">
                    <td className="border-b border-r border-slate-200 px-5 py-4 font-semibold text-slate-900">{staf.nama}</td>
                    <td className="border-b border-r border-slate-200 px-5 py-4 text-slate-600">{staf.email}</td>
                    <td className="border-b border-r border-slate-200 px-5 py-4">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#0F6E56]">Staf Gudang</span>
                    </td>
                    <td className="border-b border-slate-200 px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleHapus(staf.id, staf.nama)}
                        className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500/30"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

export default ManajemenStaf;

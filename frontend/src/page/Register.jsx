import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api';

function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    nama: '',
    nama_usaha: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password minimal terdiri dari 6 karakter.');
      return;
    }

    setLoading(true);

    try {
      const res = await apiRequest('/auth/register', 'POST', form);
      navigate('/login', { state: { successMessage: res.message } });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-10">
      <div className="absolute -left-24 -top-24 size-80 rounded-full bg-emerald-600/20 blur-3xl" />
      <div className="absolute -bottom-32 -right-24 size-96 rounded-full bg-emerald-500/10 blur-3xl" />
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-white shadow-2xl shadow-black/30">
        <div className="bg-gradient-to-br from-[#1D9E75] to-[#0F6E56] px-7 py-7 text-white">
          <div className="mb-5 grid size-11 place-items-center rounded-xl bg-white/15 text-xl font-black">G</div>
          <h1 className="text-2xl font-extrabold tracking-tight">Buat workspace baru</h1>
          <p className="mt-1 text-sm text-blue-100">Mulai kelola inventori toko dengan rapi</p>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-nama" className="block text-sm font-medium text-slate-700 mb-1">
                Nama Pemilik
              </label>
              <input
                id="reg-nama"
                type="text"
                name="nama"
                value={form.nama}
                onChange={handleChange}
                required
                placeholder="Nama lengkap pemilik"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D9E75]/20 focus:border-[#1D9E75]"
              />
            </div>

            <div>
              <label htmlFor="reg-usaha" className="block text-sm font-medium text-slate-700 mb-1">
                Nama Usaha UMKM
              </label>
              <input
                id="reg-usaha"
                type="text"
                name="nama_usaha"
                value={form.nama_usaha}
                onChange={handleChange}
                required
                placeholder="Contoh: Toko Berkah Jaya"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D9E75]/20 focus:border-[#1D9E75]"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700 mb-1">
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                placeholder="nama@usaha.com"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D9E75]/20 focus:border-[#1D9E75]"
              />
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700 mb-1">
                Password
              </label>
              <input
                id="reg-password"
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                minLength={6}
                required
                placeholder="Minimal 6 karakter"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D9E75]/20 focus:border-[#1D9E75]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-[#0F6E56] hover:bg-[#0B5945] disabled:opacity-60 text-white font-semibold rounded-lg text-sm transition-colors cursor-pointer"
            >
              {loading ? 'Memproses...' : 'Daftar Sekarang'}
            </button>
          </form>

          <p className="mt-5 text-sm text-center text-slate-600">
            Sudah punya akun?{' '}
            <Link to="/login" className="text-[#0F6E56] hover:text-[#0B5945] font-semibold hover:underline">
              Login di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;

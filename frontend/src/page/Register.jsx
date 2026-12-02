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
    <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
        <div className="bg-blue-900 px-6 py-5 text-white">
          <h1 className="text-2xl font-bold tracking-tight">Daftar Akun GudangKu</h1>
          <p className="text-sm text-blue-200 mt-1">
            Registrasi akun Pemilik UMKM
          </p>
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
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800 focus:border-blue-800"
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
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800 focus:border-blue-800"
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
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800 focus:border-blue-800"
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
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800 focus:border-blue-800"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-blue-900 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold rounded-lg text-sm transition-colors cursor-pointer"
            >
              {loading ? 'Memproses...' : 'Daftar Sekarang'}
            </button>
          </form>

          <p className="mt-5 text-sm text-center text-slate-600">
            Sudah punya akun?{' '}
            <Link to="/login" className="text-blue-800 hover:text-blue-900 font-semibold hover:underline">
              Login di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;

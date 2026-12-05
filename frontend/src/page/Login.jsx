import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api';

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMessage] = useState(() => location.state?.successMessage || '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await apiRequest('/auth/login', 'POST', { email, password });
      localStorage.setItem('token', res.token);
      localStorage.setItem('user', JSON.stringify(res.user));
      navigate('/dashboard');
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
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-white shadow-xl shadow-emerald-950/10">
        <div className="bg-gradient-to-br from-[#1D9E75] to-[#0F6E56] px-7 py-7 text-white">
          <div className="mb-5 grid size-11 place-items-center rounded-xl bg-white/15 text-xl font-black">G</div>
          <h1 className="text-2xl font-extrabold tracking-tight">Selamat datang kembali</h1>
          <p className="mt-1 text-sm text-blue-100">Masuk ke workspace GudangKu</p>
        </div>

        <div className="p-6">
          {successMessage && (
            <div className="mb-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 text-sm">
              {successMessage}
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 mb-1">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="nama@usaha.com"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D9E75]/20 focus:border-[#1D9E75]"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 mb-1">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Masukkan password"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D9E75]/20 focus:border-[#1D9E75]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-[#0F6E56] hover:bg-[#0B5945] disabled:opacity-60 text-white font-semibold rounded-lg text-sm transition-colors cursor-pointer"
            >
              {loading ? 'Memverifikasi...' : 'Masuk'}
            </button>
          </form>

          <p className="mt-5 text-sm text-center text-slate-600">
            Belum punya akun usaha?{' '}
            <Link to="/register" className="text-[#0F6E56] hover:text-[#0B5945] font-semibold hover:underline">
              Registrasi Pemilik UMKM
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;

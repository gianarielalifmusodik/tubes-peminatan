import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { clearAuth } from '../services/api';

function Navbar({ user }) {
  const navigate = useNavigate();
  const [menuTerbuka, setMenuTerbuka] = useState(false);

  const navItems = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/barang', label: 'Barang' },
    { to: '/supplier', label: 'Supplier' },
    { to: '/transaksi-stok', label: 'Transaksi' },
    { to: '/pemantauan-stok', label: 'Stok' },
    ...(user?.role === 'owner'
      ? [
          { to: '/laporan', label: 'Laporan' },
          { to: '/manajemen-staf', label: 'Manajemen Staf' },
        ]
      : []),
  ];

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  const linkClass = ({ isActive }) =>
    `relative px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-[#1D9E75] text-white shadow-md shadow-emerald-950/30'
        : 'text-blue-100 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0F6E56]/95 text-white shadow-lg shadow-slate-950/10 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex h-[4.5rem] items-center justify-between gap-5">
          <Link to="/dashboard" className="flex shrink-0 items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-[#1D9E75] to-[#0F6E56] text-lg font-black text-white shadow-lg shadow-emerald-900/25">
              G
            </span>
            <span className="hidden leading-tight sm:block">
              <span className="block text-[15px] font-extrabold tracking-tight">GudangKu</span>
              <span className="block max-w-32 truncate text-[11px] text-slate-400">
                {user?.nama_usaha || 'Inventory workspace'}
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <div className="hidden text-right leading-tight xl:block">
              <div className="text-sm font-semibold text-white">{user?.nama}</div>
              <div className="text-[11px] text-slate-400">
                {user?.role === 'owner' ? 'Pemilik toko' : 'Staf gudang'}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-red-400/20 bg-red-500/15 px-3.5 py-2 text-sm font-semibold text-red-200 hover:bg-red-500 hover:text-white"
            >
              Keluar
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMenuTerbuka((prev) => !prev)}
            className="rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm font-semibold text-white hover:bg-white/15 lg:hidden"
            aria-label="Buka menu navigasi"
          >
            {menuTerbuka ? 'Tutup' : 'Menu'}
          </button>
        </div>

        {menuTerbuka && (
          <div className="border-t border-white/10 pb-4 pt-3 lg:hidden">
            <nav className="grid grid-cols-2 gap-1 sm:grid-cols-3">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={linkClass}
                  onClick={() => setMenuTerbuka(false)}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
              <div className="text-xs text-slate-300">
                <strong>{user?.nama}</strong> · {user?.role === 'owner' ? 'Pemilik toko' : 'Staf gudang'}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md bg-red-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600"
              >
                Keluar
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

export default Navbar;

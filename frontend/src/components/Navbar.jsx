import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { clearAuth } from '../services/api';

function Navbar({ user }) {
  const navigate = useNavigate();
  const [menuTerbuka, setMenuTerbuka] = useState(false);

  const navItems = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/barang', label: 'Data Barang' },
    { to: '/supplier', label: 'Data Supplier' },
    { to: '/transaksi-stok', label: 'Transaksi Stok' },
    { to: '/pemantauan-stok', label: 'Pemantauan Stok' },
    ...(user?.role === 'owner' ? [{ to: '/laporan', label: 'Laporan' }] : []),
  ];

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  const linkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-blue-800 text-white shadow-sm'
        : 'text-blue-100 hover:bg-blue-800/60 hover:text-white'
    }`;

  return (
    <header className="bg-blue-900 text-white shadow-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16 gap-4">
          <div className="flex items-center gap-6">
            <Link to="/dashboard" className="flex flex-col leading-tight">
              <span className="text-lg font-bold tracking-tight">GudangKu</span>
              <span className="text-xs text-blue-200 truncate max-w-[180px]">
                {user?.nama_usaha || 'Sistem Inventori'}
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} className={linkClass}>
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <div className="text-right leading-tight">
              <div className="text-sm font-medium text-white">{user?.nama}</div>
              <div className="text-xs text-blue-200">
                {user?.role === 'owner' ? 'Pemilik UMKM' : 'Staf Gudang'}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              Logout
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMenuTerbuka((prev) => !prev)}
            className="md:hidden px-3 py-2 rounded-lg bg-blue-800 text-sm font-medium cursor-pointer"
            aria-label="Toggle menu navigasi"
          >
            {menuTerbuka ? 'Tutup' : 'Menu'}
          </button>
        </div>

        {menuTerbuka && (
          <div className="md:hidden pb-4 pt-2 border-t border-blue-800 space-y-2">
            <nav className="flex flex-col gap-1">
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
            <div className="pt-2 border-t border-blue-800 flex items-center justify-between">
              <div className="text-xs text-blue-100">
                <strong>{user?.nama}</strong> ({user?.role === 'owner' ? 'Pemilik UMKM' : 'Staf Gudang'})
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-md cursor-pointer"
              >
                Logout
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

export default Navbar;

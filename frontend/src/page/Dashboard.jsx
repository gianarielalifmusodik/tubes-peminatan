import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';
import Navbar from '../components/Navbar';
import { apiRequest, getStoredUser } from '../services/api';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend);

function Dashboard() {
  const [user] = useState(() => getStoredUser());
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    let aktif = true;
    apiRequest('/dashboard')
      .then((result) => { if (aktif) setData(result); })
      .catch((err) => { if (aktif) setError(err.message); });
    return () => { aktif = false; };
  }, [user]);

  if (!user) return null;

  const summary = data?.ringkasan || { stokMasuk: 0, stokKeluar: 0, totalBarang: 0, perluPerhatian: 0 };
  const cards = [
    { label: 'Stok Masuk', value: summary.stokMasuk, color: 'border-emerald-500', valueColor: 'text-emerald-700' },
    { label: 'Stok Keluar', value: summary.stokKeluar, color: 'border-orange-500', valueColor: 'text-orange-700' },
    { label: 'Total Jenis Barang', value: summary.totalBarang, color: 'border-blue-600', valueColor: 'text-blue-700' },
    { label: 'Perlu Perhatian', value: summary.perluPerhatian, color: 'border-amber-500', valueColor: 'text-amber-700' },
  ];

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, color: '#475569' } } },
    scales: { x: { grid: { display: false }, ticks: { color: '#64748b' } }, y: { beginAtZero: true, ticks: { precision: 0, color: '#64748b' }, grid: { color: '#e2e8f0' } } },
  };
  const chartColors = { masuk: '#1D9E75', keluar: '#D97706' };
  const dailyData = {
    labels: (data?.harian || []).map((item) => item.hari),
    datasets: [
      { label: 'Stok Masuk', data: (data?.harian || []).map((item) => item.masuk), backgroundColor: chartColors.masuk, borderRadius: 5 },
      { label: 'Stok Keluar', data: (data?.harian || []).map((item) => item.keluar), backgroundColor: chartColors.keluar, borderRadius: 5 },
    ],
  };
  const weeklyData = {
    labels: (data?.mingguan || []).map((item) => item.label),
    datasets: [
      { label: 'Stok Masuk', data: (data?.mingguan || []).map((item) => item.masuk), borderColor: chartColors.masuk, backgroundColor: chartColors.masuk, tension: 0.35, pointRadius: 4 },
      { label: 'Stok Keluar', data: (data?.mingguan || []).map((item) => item.keluar), borderColor: chartColors.keluar, backgroundColor: chartColors.keluar, tension: 0.35, pointRadius: 4 },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <header className="text-center">
          <h1 className="heading-gradient text-4xl font-extrabold tracking-tight sm:text-5xl">GudangKu</h1>
          <p className="mt-2 text-sm font-medium text-slate-500">{user.nama_usaha || '{Nama UMKM}'}</p>
        </header>

        <nav className="overflow-x-auto rounded-2xl bg-slate-200/70 p-1.5">
          <div className="flex min-w-max items-center justify-center gap-1">
            {[
              ['/barang', 'Data Barang'], ['/supplier', 'Data Supplier'], ['/transaksi-stok', 'Transaksi Stok'], ['/pemantauan-stok', 'Pemantauan Stok'], ...(user.role === 'owner' ? [['/laporan', 'Laporan Inventori']] : []),
            ].map(([to, label]) => <Link key={to} to={to} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-sm">{label}</Link>)}
          </div>
        </nav>

        {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {cards.map((card) => <div key={card.label} className={`rounded-xl border border-slate-200 border-l-4 ${card.color} bg-white p-5 shadow-sm`}><p className="text-sm font-medium text-slate-500">{card.label}</p><p className={`mt-2 text-3xl font-extrabold ${card.valueColor}`}>{card.value}</p><p className="mt-1 text-xs text-slate-400">Bulan ini</p></div>)}
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-base font-bold text-slate-900">Stok masuk vs keluar per hari</h2><div className="h-72">{data ? <Bar data={dailyData} options={chartOptions} /> : <div className="grid h-full place-items-center text-sm text-slate-400">Memuat grafik...</div>}</div></article>
          <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-base font-bold text-slate-900">Tren stok per minggu</h2><div className="h-72">{data ? <Line data={weeklyData} options={chartOptions} /> : <div className="grid h-full place-items-center text-sm text-slate-400">Memuat grafik...</div>}</div></article>
        </section>

        {user.role === 'owner' && <div className="text-center"><Link to="/manajemen-staf" className="text-sm font-semibold text-blue-700 hover:text-blue-900">Kelola Manajemen Staf →</Link></div>}
      </main>
    </div>
  );
}

export default Dashboard;

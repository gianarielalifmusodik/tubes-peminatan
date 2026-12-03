import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import Navbar from '../components/Navbar';
import { apiRequest, getStoredUser } from '../services/api';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

function getLocalDateStr(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDefaultPeriod() {
  const now = new Date();
  const start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const end = getLocalDateStr(now);
  return { start, end };
}

const JUDUL_JENIS = {
  masuk: 'Rekap Stok Masuk',
  keluar: 'Rekap Stok Keluar',
  ketersediaan: 'Ringkasan Ketersediaan Stok',
};

function badgeClassStatus(status) {
  if (status === 'Habis') return 'bg-red-100 text-red-800 border-red-300';
  if (status === 'Menipis') return 'bg-amber-100 text-amber-800 border-amber-300';
  return 'bg-emerald-100 text-emerald-800 border-emerald-300';
}

function Laporan() {
  const [user] = useState(() => getStoredUser());
  const defaultPeriod = useMemo(() => getDefaultPeriod(), []);

  const [tanggalAwal, setTanggalAwal] = useState(defaultPeriod.start);
  const [tanggalAkhir, setTanggalAkhir] = useState(defaultPeriod.end);
  const [jenisLaporan, setJenisLaporan] = useState('masuk'); // 'masuk' | 'keluar' | 'ketersediaan'

  const [laporan, setLaporan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const ambilLaporan = useCallback(async (start, end) => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(
        `/laporan?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`,
        'GET'
      );
      setLaporan(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user || user.role !== 'owner') return;

    const muatLaporanAwal = async () => {
      await ambilLaporan(defaultPeriod.start, defaultPeriod.end);
    };

    muatLaporanAwal();
  }, [user, ambilLaporan, defaultPeriod.start, defaultPeriod.end]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    if (!tanggalAwal || !tanggalAkhir) {
      setError('Tanggal awal dan tanggal akhir wajib diisi.');
      return;
    }
    if (tanggalAwal > tanggalAkhir) {
      setError('Tanggal awal tidak boleh lebih besar dari tanggal akhir.');
      return;
    }
    ambilLaporan(tanggalAwal, tanggalAkhir);
  };

  // Konfigurasi Chart.js (Bar Chart)
  const chartConfig = useMemo(() => {
    if (!laporan) return null;

    if (jenisLaporan === 'ketersediaan') {
      const items = laporan.ketersediaanStok || [];
      return {
        judul: 'Perbandingan Stok Saat Ini vs Stok Minimum per Barang',
        labels: items.map((item) => item.nama_barang),
        datasets: [
          {
            label: 'Stok Saat Ini',
            data: items.map((item) => Number(item.stok_saat_ini || 0)),
            backgroundColor: '#2563eb',
            borderRadius: 4,
            barPercentage: 0.75,
            categoryPercentage: 0.7,
          },
          {
            label: 'Stok Minimum',
            data: items.map((item) => Number(item.stok_minimum || 0)),
            backgroundColor: '#d97706',
            borderRadius: 4,
            barPercentage: 0.75,
            categoryPercentage: 0.7,
          },
        ],
      };
    }

    const perbandingan = laporan.perbandinganPerBarang || [];
    return {
      judul: 'Perbandingan Stok Masuk vs Stok Keluar per Barang',
      labels: perbandingan.map((item) => item.nama_barang),
      datasets: [
        {
          label: 'Total Stok Masuk',
          data: perbandingan.map((item) => Number(item.total_masuk || 0)),
          backgroundColor: '#0d9488',
          borderRadius: 4,
          barPercentage: 0.75,
          categoryPercentage: 0.7,
        },
        {
          label: 'Total Stok Keluar',
          data: perbandingan.map((item) => Number(item.total_keluar || 0)),
          backgroundColor: '#d97706',
          borderRadius: 4,
          barPercentage: 0.75,
          categoryPercentage: 0.7,
        },
      ],
    };
  }, [laporan, jenisLaporan]);

  const chartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          position: 'top',
          align: 'start',
          labels: {
            color: '#334155',
            usePointStyle: true,
            pointStyle: 'rectRounded',
            padding: 16,
            font: { size: 12, weight: '600' },
          },
        },
        tooltip: {
          backgroundColor: '#0f172a',
          titleColor: '#f8fafc',
          bodyColor: '#e2e8f0',
          padding: 10,
          cornerRadius: 8,
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#334155', font: { size: 12 } },
        },
        y: {
          beginAtZero: true,
          ticks: {
            precision: 0,
            color: '#475569',
            font: { size: 12 },
          },
          grid: {
            color: '#e2e8f0',
          },
          border: { display: false },
        },
      },
    }),
    []
  );

  const handleExportPdf = () => {
    if (!laporan) return;

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const namaUsaha = user?.nama_usaha || 'GudangKu';
    const judul = `Laporan Inventori — ${JUDUL_JENIS[jenisLaporan]}`;
    const periodeTeks = `Periode: ${laporan.periode.start} s/d ${laporan.periode.end}`;
    const tanggalCetak = `Dicetak pada: ${getLocalDateStr()} oleh ${user?.nama || 'Owner'}`;

    // Kop Usaha
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 58, 138);
    doc.text(namaUsaha, 14, 16);

    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(judul, 14, 23);

    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(periodeTeks, 14, 29);
    doc.text(tanggalCetak, 14, 34);

    doc.setDrawColor(203, 213, 225);
    doc.line(14, 37, 196, 37);

    const tableData = jenisLaporan === 'masuk'
      ? {
          head: [['No', 'Tanggal', 'Nama Barang', 'Supplier', 'Jumlah', 'Keterangan', 'Pencatat']],
          body: (laporan.stokMasuk || []).map((row, idx) => [
            idx + 1,
            String(row.tanggal_masuk || '').slice(0, 10),
            row.nama_barang,
            row.nama_supplier || '-',
            `+${row.jumlah_masuk} ${row.satuan}`,
            row.keterangan || '-',
            row.nama_pencatat || '-',
          ]),
        }
      : jenisLaporan === 'keluar'
        ? {
            head: [['No', 'Tanggal', 'Nama Barang', 'Kategori', 'Jumlah', 'Keterangan', 'Pencatat']],
            body: (laporan.stokKeluar || []).map((row, idx) => [
              idx + 1,
              String(row.tanggal_keluar || '').slice(0, 10),
              row.nama_barang,
              row.kategori,
              `-${row.jumlah_keluar} ${row.satuan}`,
              row.keterangan || '-',
              row.nama_pencatat || '-',
            ]),
          }
        : {
            head: [['No', 'Nama Barang', 'Kategori', 'Supplier', 'Stok Min', 'Stok Kini', 'Status']],
            body: (laporan.ketersediaanStok || []).map((row, idx) => [
              idx + 1,
              row.nama_barang,
              row.kategori,
              row.nama_supplier || '-',
              `${row.stok_minimum} ${row.satuan}`,
              `${row.stok_saat_ini} ${row.satuan}`,
              row.status,
            ]),
          };

    autoTable(doc, {
      startY: 42,
      head: tableData.head,
      body: tableData.body.length > 0 ? tableData.body : [['-', 'Tidak ada data pada periode ini', '', '', '', '', '']],
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    const filename = `Laporan_${jenisLaporan}_${laporan.periode.start}_sd_${laporan.periode.end}.pdf`;
    doc.save(filename);
  };

  const handleExportExcel = () => {
    if (!laporan) return;

    const wb = XLSX.utils.book_new();
    const namaUsaha = user?.nama_usaha || 'GudangKu';

    const ringkasanRows = [
      { Keterangan: 'Nama Usaha', Nilai: namaUsaha },
      { Keterangan: 'Jenis Laporan', Nilai: JUDUL_JENIS[jenisLaporan] },
      { Keterangan: 'Periode', Nilai: `${laporan.periode.start} s/d ${laporan.periode.end}` },
      { Keterangan: 'Total Transaksi Masuk', Nilai: laporan.ringkasan.totalTransaksiMasuk },
      { Keterangan: 'Total Unit Masuk', Nilai: laporan.ringkasan.totalUnitMasuk },
      { Keterangan: 'Total Transaksi Keluar', Nilai: laporan.ringkasan.totalTransaksiKeluar },
      { Keterangan: 'Total Unit Keluar', Nilai: laporan.ringkasan.totalUnitKeluar },
      { Keterangan: 'Total Jenis Barang', Nilai: laporan.ringkasan.totalBarang },
      { Keterangan: 'Stok Aman', Nilai: laporan.ringkasan.jumlahAman },
      { Keterangan: 'Stok Menipis', Nilai: laporan.ringkasan.jumlahMenipis },
      { Keterangan: 'Stok Habis', Nilai: laporan.ringkasan.jumlahHabis },
    ];

    const detailData = jenisLaporan === 'masuk'
      ? {
          sheetName: 'Stok Masuk',
          rows: (laporan.stokMasuk || []).map((row, idx) => ({
            No: idx + 1,
            Tanggal: String(row.tanggal_masuk || '').slice(0, 10),
            'Nama Barang': row.nama_barang,
            Kategori: row.kategori,
            Supplier: row.nama_supplier || '-',
            'Jumlah Masuk': Number(row.jumlah_masuk),
            Satuan: row.satuan,
            Keterangan: row.keterangan || '-',
            'Dicatat Oleh': row.nama_pencatat || '-',
          })),
        }
      : jenisLaporan === 'keluar'
        ? {
            sheetName: 'Stok Keluar',
            rows: (laporan.stokKeluar || []).map((row, idx) => ({
              No: idx + 1,
              Tanggal: String(row.tanggal_keluar || '').slice(0, 10),
              'Nama Barang': row.nama_barang,
              Kategori: row.kategori,
              'Jumlah Keluar': Number(row.jumlah_keluar),
              Satuan: row.satuan,
              Keterangan: row.keterangan || '-',
              'Dicatat Oleh': row.nama_pencatat || '-',
            })),
          }
        : {
            sheetName: 'Ketersediaan Stok',
            rows: (laporan.ketersediaanStok || []).map((row, idx) => ({
              No: idx + 1,
              'Nama Barang': row.nama_barang,
              Kategori: row.kategori,
              Supplier: row.nama_supplier || '-',
              'Stok Minimum': Number(row.stok_minimum),
              'Stok Saat Ini': Number(row.stok_saat_ini),
              Satuan: row.satuan,
              'Masuk (Periode)': Number(row.total_masuk_periode),
              'Keluar (Periode)': Number(row.total_keluar_periode),
              Status: row.status,
            })),
          };

    const wsDetail = XLSX.utils.json_to_sheet(
      detailData.rows.length > 0 ? detailData.rows : [{ Info: 'Tidak ada data pada periode ini.' }]
    );
    const wsRingkasan = XLSX.utils.json_to_sheet(ringkasanRows);

    XLSX.utils.book_append_sheet(wb, wsDetail, detailData.sheetName);
    XLSX.utils.book_append_sheet(wb, wsRingkasan, 'Ringkasan');

    const filename = `Laporan_${jenisLaporan}_${laporan.periode.start}_sd_${laporan.periode.end}.xlsx`;
    XLSX.writeFile(wb, filename);
  };

  if (!user || user.role !== 'owner') return null;

  const ringkasan = laporan?.ringkasan;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Header & Tombol Ekspor */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="heading-gradient text-2xl font-extrabold">Laporan Inventori</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Analitik pergerakan stok, grafik perbandingan, serta ekspor dokumen PDF dan Excel.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={loading || !laporan}
              className="px-4 py-2 bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Unduh PDF
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={loading || !laporan}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Unduh Excel (.xlsx)
            </button>
          </div>
        </div>

        {/* Bar Filter Periode & Jenis Laporan */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <form onSubmit={handleFilterSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label htmlFor="lap-start" className="block text-xs font-medium text-slate-600 mb-1">
                Tanggal Awal
              </label>
              <input
                id="lap-start"
                type="date"
                value={tanggalAwal}
                onChange={(e) => setTanggalAwal(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
              />
            </div>

            <div>
              <label htmlFor="lap-end" className="block text-xs font-medium text-slate-600 mb-1">
                Tanggal Akhir
              </label>
              <input
                id="lap-end"
                type="date"
                value={tanggalAkhir}
                onChange={(e) => setTanggalAkhir(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
              />
            </div>

            <div>
              <label htmlFor="lap-jenis" className="block text-xs font-medium text-slate-600 mb-1">
                Jenis Laporan
              </label>
              <select
                id="lap-jenis"
                value={jenisLaporan}
                onChange={(e) => setJenisLaporan(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
              >
                <option value="masuk">Rekap Stok Masuk</option>
                <option value="keluar">Rekap Stok Keluar</option>
                <option value="ketersediaan">Ringkasan Ketersediaan Stok</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-blue-900 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {loading ? 'Memuat...' : 'Terapkan Filter'}
            </button>
          </form>
        </section>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {/* Kartu Ringkasan KPI */}
        {ringkasan && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs font-medium text-slate-500">Total Masuk (Periode)</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">+{ringkasan.totalUnitMasuk}</div>
              <div className="text-xs text-slate-500 mt-0.5">{ringkasan.totalTransaksiMasuk} transaksi</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs font-medium text-slate-500">Total Keluar (Periode)</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">-{ringkasan.totalUnitKeluar}</div>
              <div className="text-xs text-slate-500 mt-0.5">{ringkasan.totalTransaksiKeluar} transaksi</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs font-medium text-slate-500">Total Jenis Barang</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{ringkasan.totalBarang}</div>
              <div className="text-xs text-slate-500 mt-0.5">{ringkasan.totalStokSaatIni} total unit stok</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs font-medium text-slate-500">Perlu Perhatian</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {ringkasan.jumlahMenipis + ringkasan.jumlahHabis}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {ringkasan.jumlahMenipis} menipis · {ringkasan.jumlahHabis} habis
              </div>
            </div>
          </section>
        )}

        {/* Visualisasi Grafik Chart.js */}
        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-900">
              {chartConfig?.judul || 'Grafik Inventori'}
            </h2>
            {laporan && (
              <p className="text-xs text-slate-500 mt-0.5">
                Periode {laporan.periode.start} s/d {laporan.periode.end}
              </p>
            )}
          </div>

          {loading ? (
            <div className="h-72 flex items-center justify-center text-sm text-slate-500">
              Memuat grafik...
            </div>
          ) : !chartConfig || chartConfig.labels.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
              Belum ada data untuk ditampilkan pada grafik di periode ini.
            </div>
          ) : (
            <div className="h-80 w-full">
              <Bar data={chartConfig} options={chartOptions} />
            </div>
          )}
        </section>

        {/* Tabel Rekapitulasi Data */}
        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">{JUDUL_JENIS[jenisLaporan]}</h2>
            {laporan && (
              <span className="text-xs text-slate-500">
                Periode: {laporan.periode.start} s/d {laporan.periode.end}
              </span>
            )}
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            {jenisLaporan === 'masuk' && (
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Tanggal</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Nama Barang</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Supplier</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Jumlah Masuk</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Keterangan</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Dicatat Oleh</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {loading ? (
                    <tr>
                      <td colSpan="6" className="px-4 py-6 text-center text-slate-500">
                        Memuat data laporan...
                      </td>
                    </tr>
                  ) : !laporan?.stokMasuk?.length ? (
                    <tr>
                      <td colSpan="6" className="px-4 py-6 text-center text-slate-500">
                        Tidak ada transaksi stok masuk pada periode ini.
                      </td>
                    </tr>
                  ) : (
                    laporan.stokMasuk.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                          {String(row.tanggal_masuk || '').slice(0, 10)}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900">{row.nama_barang}</td>
                        <td className="px-4 py-3 text-slate-600">{row.nama_supplier || '-'}</td>
                        <td className="px-4 py-3 font-semibold text-teal-700 whitespace-nowrap">
                          +{row.jumlah_masuk} {row.satuan}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{row.keterangan || '-'}</td>
                        <td className="px-4 py-3 text-slate-700">{row.nama_pencatat || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {jenisLaporan === 'keluar' && (
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Tanggal</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Nama Barang</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Kategori</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Jumlah Keluar</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Keterangan</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Dicatat Oleh</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {loading ? (
                    <tr>
                      <td colSpan="6" className="px-4 py-6 text-center text-slate-500">
                        Memuat data laporan...
                      </td>
                    </tr>
                  ) : !laporan?.stokKeluar?.length ? (
                    <tr>
                      <td colSpan="6" className="px-4 py-6 text-center text-slate-500">
                        Tidak ada transaksi stok keluar pada periode ini.
                      </td>
                    </tr>
                  ) : (
                    laporan.stokKeluar.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                          {String(row.tanggal_keluar || '').slice(0, 10)}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900">{row.nama_barang}</td>
                        <td className="px-4 py-3 text-slate-600">{row.kategori}</td>
                        <td className="px-4 py-3 font-semibold text-amber-700 whitespace-nowrap">
                          -{row.jumlah_keluar} {row.satuan}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{row.keterangan || '-'}</td>
                        <td className="px-4 py-3 text-slate-700">{row.nama_pencatat || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {jenisLaporan === 'ketersediaan' && (
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Nama Barang</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Kategori</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Supplier</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Masuk (Periode)</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Keluar (Periode)</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Stok Min</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Stok Kini</th>
                    <th className="px-4 py-3 font-semibold border-b border-slate-200">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {loading ? (
                    <tr>
                      <td colSpan="8" className="px-4 py-6 text-center text-slate-500">
                        Memuat data laporan...
                      </td>
                    </tr>
                  ) : !laporan?.ketersediaanStok?.length ? (
                    <tr>
                      <td colSpan="8" className="px-4 py-6 text-center text-slate-500">
                        Belum ada data barang.
                      </td>
                    </tr>
                  ) : (
                    laporan.ketersediaanStok.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-semibold text-slate-900">{row.nama_barang}</td>
                        <td className="px-4 py-3 text-slate-600">{row.kategori}</td>
                        <td className="px-4 py-3 text-slate-600">{row.nama_supplier || '-'}</td>
                        <td className="px-4 py-3 text-teal-700 font-medium">
                          +{row.total_masuk_periode} {row.satuan}
                        </td>
                        <td className="px-4 py-3 text-amber-700 font-medium">
                          -{row.total_keluar_periode} {row.satuan}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {row.stok_minimum} {row.satuan}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          {row.stok_saat_ini} {row.satuan}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeClassStatus(
                              row.status
                            )}`}
                          >
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default Laporan;

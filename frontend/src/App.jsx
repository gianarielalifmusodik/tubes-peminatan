import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { getStoredUser } from './services/api';
import Login from './page/Login';
import Register from './page/Register';
import Dashboard from './page/Dashboard';
import Barang from './page/Barang';
import Supplier from './page/Supplier';
import TransaksiStok from './page/TransaksiStok';
import PemantauanStok from './page/PemantauanStok';
import Laporan from './page/Laporan';
import ManajemenStaf from './page/ManajemenStaf';

function ProtectedRoute({ children }) {
  const user = getStoredUser();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function OwnerRoute({ children }) {
  const user = getStoredUser();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== 'owner') {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function GuestRoute({ children }) {
  const user = getStoredUser();
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route
          path="/login"
          element={
            <GuestRoute>
              <Login />
            </GuestRoute>
          }
        />
        <Route
          path="/register"
          element={
            <GuestRoute>
              <Register />
            </GuestRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/barang"
          element={
            <ProtectedRoute>
              <Barang />
            </ProtectedRoute>
          }
        />
        <Route
          path="/supplier"
          element={
            <ProtectedRoute>
              <Supplier />
            </ProtectedRoute>
          }
        />
        <Route
          path="/transaksi-stok"
          element={
            <ProtectedRoute>
              <TransaksiStok />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pemantauan-stok"
          element={
            <ProtectedRoute>
              <PemantauanStok />
            </ProtectedRoute>
          }
        />
        <Route
          path="/laporan"
          element={
            <OwnerRoute>
              <Laporan />
            </OwnerRoute>
          }
        />
        <Route
          path="/manajemen-staf"
          element={
            <OwnerRoute>
              <ManajemenStaf />
            </OwnerRoute>
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

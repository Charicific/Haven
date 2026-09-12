import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import AdminLogin from './pages/AdminLogin'
import RegisterHospital from './pages/RegisterHospital'
import HospitalDashboard from './pages/HospitalDashboard'
import AdminHub from './pages/AdminHub'
import AuthGuard from './components/AuthGuard'

function App() {
  return (
    <Routes>
      {/* Hospital Portal */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<RegisterHospital />} />
      <Route path="/dashboard" element={
        <AuthGuard requiredRole="hospital">
          <HospitalDashboard />
        </AuthGuard>
      } />

      {/* Admin Portal */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin/dashboard" element={
        <AuthGuard requiredRole="admin" redirectTo="/admin/login">
          <AdminHub />
        </AuthGuard>
      } />

      {/* Default redirect */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default App

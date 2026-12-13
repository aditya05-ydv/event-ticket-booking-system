import { Routes, Route } from 'react-router-dom'

import { AuthProvider } from './auth/AuthProvider'
import { ProtectedRoute } from './auth/ProtectedRoute'
import MainLayout from './layouts/MainLayout'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import AdminDashboard from './pages/AdminDashboard'
import EventsDashboard from './pages/EventsDashboard'
import MyBookings from './pages/MyBookings'

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<EventsDashboard />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Require authentication to access personal bookings. */}
          <Route element={<ProtectedRoute />}>
           <Route
  path="/my-bookings"
  element={<MyBookings />}
/>
          </Route>
        </Route>

        {/* Restrict administrative routes to authorized administrators. */}
        <Route element={<ProtectedRoute adminOnly />}>
          <Route path="/admin" element={<AdminDashboard />} />
        </Route>

        <Route path="*" element={<h1>404 - Page Not Found</h1>} />
      </Routes>
    </AuthProvider>
  )
}

export default App
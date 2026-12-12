import { Routes, Route } from 'react-router-dom'

import { AuthProvider } from './auth/AuthProvider'
import MainLayout from './layouts/MainLayout'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import AdminDashboard from './pages/AdminDashboard'

function App() {
  return (
    // Share authentication state across all application routes.
    <AuthProvider>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<h1>Explore Events</h1>} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/my-bookings" element={<h1>My Bookings</h1>} />
        </Route>

        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="*" element={<h1>404 - Page Not Found</h1>} />
      </Routes>
    </AuthProvider>
  )
}

export default App
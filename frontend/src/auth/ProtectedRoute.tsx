import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './useAuth'

interface ProtectedRouteProps {
  adminOnly?: boolean
}

export function ProtectedRoute({
  adminOnly = false,
}: ProtectedRouteProps) {
  const { user, token } = useAuth()

  // Redirect unauthenticated users to the login page.
  if (!user || !token) {
    return <Navigate to="/login" replace />
  }

  // Restrict administrative pages to users with the admin role.
  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  // Render the requested route after authentication and role checks.
  return <Outlet />
}
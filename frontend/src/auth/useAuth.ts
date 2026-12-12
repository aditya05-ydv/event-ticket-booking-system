import { useContext } from 'react'
import { AuthContext } from './AuthContext'

// Provide a reusable way to access authentication state and actions.
export function useAuth() {
  const context = useContext(AuthContext)

  // Prevent authentication access outside the required provider.
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }

  return context
}
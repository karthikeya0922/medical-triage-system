import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authAPI, setUnauthorizedHandler, tokenStorage } from '../services/api'

const AuthContext = createContext(null)

export const ROLE_LABELS = { admin: 'Admin', doctor: 'Doctor', nurse: 'Nurse' }

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const logout = useCallback(() => {
    tokenStorage.clear()
    setUser(null)
  }, [])

  // Restore the session from a saved token on page load
  useEffect(() => {
    setUnauthorizedHandler(logout)
    if (!tokenStorage.get()) {
      setLoading(false)
      return
    }
    authAPI.me()
      .then((response) => setUser(response.data))
      .catch(() => logout())
      .finally(() => setLoading(false))
  }, [logout])

  const login = async (username, password) => {
    const response = await authAPI.login(username, password)
    tokenStorage.set(response.data.access_token)
    setUser(response.data.user)
    return response.data.user
  }

  const hasRole = (...roles) => !!user && roles.includes(user.role)

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside an AuthProvider')
  return context
}

import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const refreshMe = useCallback(async () => {
    try {
      const response = await api.get('/admin/me')
      if (response.success) setUser(response.data)
      else setUser(null)
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        sessionStorage.removeItem('adminToken')
      }
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshMe()
    const onUnauthorized = () => setUser(null)
    window.addEventListener('admin:unauthorized', onUnauthorized)
    return () => window.removeEventListener('admin:unauthorized', onUnauthorized)
  }, [refreshMe])

  const login = async (email, password) => {
    const response = await api.post('/admin/login', { email, password })
    if (response.token) {
      sessionStorage.setItem('adminToken', response.token)
    }
    setUser(response.user)
    return response
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // ignore
    }
    sessionStorage.removeItem('adminToken')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
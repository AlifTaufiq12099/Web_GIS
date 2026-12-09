import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { checkAdminSession, getAuthToken, loginAdmin, setAuthToken } from './api'

interface AuthContextValue {
  isAdmin: boolean
  username: string | null
  checking: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false)
  const [username, setUsername] = useState<string | null>(null)
  const [checking, setChecking] = useState(() => Boolean(getAuthToken()))

  useEffect(() => {
    if (!getAuthToken()) {
      setChecking(false)
      return
    }
    let active = true
    checkAdminSession().then((session) => {
      if (!active) return
      setIsAdmin(session.authenticated)
      setUsername(session.authenticated ? (session.username ?? 'admin') : null)
      setChecking(false)
    })
    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (user: string, pass: string) => {
    const result = await loginAdmin(user, pass)
    setAuthToken(result.token)
    setIsAdmin(true)
    setUsername(result.username)
  }, [])

  const logout = useCallback(() => {
    setAuthToken(null)
    setIsAdmin(false)
    setUsername(null)
  }, [])

  return (
    <AuthContext.Provider value={{ isAdmin, username, checking, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider')
  return ctx
}

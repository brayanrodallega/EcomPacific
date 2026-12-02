import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import * as authService from '../services/authService'
import type { SessionUser } from '../services/authService'

interface AuthState { user: SessionUser | null; loading: boolean; signIn: (email: string, password: string) => Promise<void>; signOut: () => Promise<void> }
const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { authService.getSession().then(setUser).catch(() => setUser(null)).finally(() => setLoading(false)) }, [])
  const signIn = async (email: string, password: string) => { const session = await authService.login(email, password); setUser(session) }
  const signOut = async () => { await authService.logout(); setUser(null) }
  return <AuthContext.Provider value={{ user, loading, signIn, signOut }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return value
}

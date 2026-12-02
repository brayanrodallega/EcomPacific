import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, ShieldCheck } from 'lucide-react'
import { useAuth } from '../state/AuthContext'

export function AdminPage() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const closeSession = async () => { try { await signOut(); navigate('/', { replace: true }) } catch { setError('No se pudo cerrar la sesión. Intenta nuevamente.') } }
  return <main className="admin-page"><header className="admin-top"><a href="/" className="dashboard-brand">EcomPacific</a><button onClick={closeSession}><LogOut size={16}/> Cerrar sesión</button></header><section className="admin-welcome"><span><ShieldCheck size={15}/> ÁREA PRIVADA</span><h1>Hola, {user?.nombre}.</h1><p>Tu sesión está activa como {user?.rol.toLowerCase()}.</p>{error && <p className="auth-error" role="alert">{error}</p>}</section></main>
}

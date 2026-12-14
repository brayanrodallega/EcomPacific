import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { Header } from '../components/Header'
import { ApiError, clearSession, login, logout, profile, readSession } from '../services/authService'
import type { User } from '../services/authService'
import './LoginPage.css'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setStatus('')
    try { await login(email.trim(), password); navigate('/admin', { replace: true }) }
    catch (error) {
      setStatus(error instanceof ApiError && error.status === 401 ? 'Correo o contraseña incorrectos.' : error instanceof Error && error.message === 'Esta cuenta no tiene acceso administrativo.' ? error.message : 'No se pudo iniciar sesión. Inténtalo nuevamente.')
    } finally { setBusy(false) }
  }
  return <div className="auth-screen"><Header variant="dashboard" search="" onSearch={() => undefined}/><main className="hu-main wrap">
    <h1>Acceso administrativo</h1><p className="hu-sub">Ingresa para gestionar el catálogo, las existencias y los pedidos.</p>
    <section className="hu-card hu-login"><form onSubmit={submit}>
      <label>Correo electrónico<input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} placeholder="nombre@correo.com"/></label>
      <label>Contraseña<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} placeholder="••••••••"/></label>
      <div className="hu-error-space">{status && <p role="alert">{status}</p>}</div>
      <div className="hu-actions"><button className="hu-button" type="submit" disabled={busy}>{busy ? 'Ingresando…' : 'Ingresar'}</button><Link className="hu-button hu-secondary" to="/">Volver a la tienda</Link></div>
    </form></section>
  </main><footer className="hu-footer wrap">EcomPacific</footer></div>
}
export function AdminPage() {
  const [user, setUser] = useState<User>()
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  useEffect(() => {
    let active = true
    const session = readSession()
    if (!session) { navigate('/login', { replace: true }); return }
    profile(session).then(user => { if (active) setUser(user) }).catch(() => {
      if (active) { clearSession(); navigate('/login', { replace: true }) }
    })
    return () => { active = false }
  }, [navigate])
  async function signOut() {
    setBusy(true)
    const session = readSession()
    if (session) {
      try { await logout(session) } catch { clearSession() }
    }
    navigate('/login', { replace: true })
  }
  return <div className="auth-screen"><Header variant="dashboard" search="" onSearch={() => undefined}/><main className="hu-main wrap">
    {!user ? <h1 role="status">Comprobando sesión…</h1> : <><h1>Administración</h1><p className="hu-sub">Área privada · sesión validada</p>
    <section className="hu-card hu-state"><h2>Bienvenido, {user.nombre}</h2><p>Sesión iniciada con rol {user.rol}.</p><div className="hu-actions"><button className="hu-button" onClick={signOut} disabled={busy}>Cerrar sesión</button><Link className="hu-button hu-secondary" to="/admin/productos">Productos</Link><Link className="hu-button hu-secondary" to="/admin/pedidos">Pedidos</Link><Link className="hu-button hu-secondary" to="/">Ver tienda</Link></div></section><Outlet/></>}
  </main><footer className="hu-footer wrap">EcomPacific</footer></div>
}

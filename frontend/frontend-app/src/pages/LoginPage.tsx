import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, KeyRound } from 'lucide-react'
import { useAuth } from '../state/AuthContext'

export function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const destination = (location.state as { from?: string } | null)?.from ?? '/admin'
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(''); setSubmitting(true)
    try { await signIn(email, password); navigate(destination, { replace: true }) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'No fue posible iniciar sesión.') }
    finally { setSubmitting(false) }
  }
  return <main className="auth-page"><Link to="/" className="auth-back"><ArrowLeft size={16}/> Volver a la tienda</Link><section className="auth-card"><div className="auth-icon"><KeyRound size={22}/></div><span className="auth-kicker">ECOMPACIFIC · ACCESO</span><h1>Qué bueno verte.</h1><p>Ingresa con tu cuenta para continuar.</p><form onSubmit={submit}><label>Correo electrónico<input type="email" autoComplete="username" required maxLength={255} value={email} onChange={event => setEmail(event.target.value)} placeholder="nombre@correo.com"/></label><label>Contraseña<input type="password" autoComplete="current-password" required minLength={8} maxLength={128} value={password} onChange={event => setPassword(event.target.value)} placeholder="Tu contraseña"/></label>{error && <div className="auth-error" role="alert">{error}</div>}<button className="auth-submit" type="submit" disabled={submitting}>{submitting ? 'Ingresando…' : 'Iniciar sesión'}</button></form></section></main>
}

export type User = { id: number; email: string; nombre: string; rol: string }
type Session = { accessToken: string; usuario: User }

const base = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')
const key = 'ecompacific-session'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number) {
    super('No pudimos completar la solicitud. Inténtalo nuevamente.')
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(base + '/auth' + path, {
    ...init,
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok || payload?.success !== true) throw new ApiError(response.status)
  return payload.data as T
}

export function readSession(): Session | null {
  try {
    const session = JSON.parse(sessionStorage.getItem(key) ?? 'null') as Session | null
    return session?.accessToken && session.usuario?.rol === 'ADMIN' ? session : null
  } catch { return null }
}

export async function login(email: string, password: string) {
  const session = await request<Session>('/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (session?.usuario?.rol !== 'ADMIN') throw new Error('Esta cuenta no tiene acceso administrativo.')
  if (!session.accessToken) throw new Error('No pudimos validar la sesión.')
  const { accessToken, usuario } = session
  sessionStorage.setItem(key, JSON.stringify({ accessToken, usuario }))
}

export async function profile(session: Session) {
  const user = await request<User>('/me', { headers: { Authorization: 'Bearer ' + session.accessToken } })
  if (user.rol !== 'ADMIN') throw new Error('Acceso no autorizado.')
  return user
}

export function clearSession() { sessionStorage.removeItem(key) }

export async function logout(session: Session) {
  try {
    await request('/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + session.accessToken } })
  } finally { clearSession() }
}

export interface SessionUser { id: number; email: string; nombre: string; rol: 'ADMIN' | 'VENDEDOR' | 'CLIENTE' }
const API_URL = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, '')

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { ...options, credentials: 'include', headers: { 'Content-Type': 'application/json', ...options?.headers } })
  const result = await response.json().catch(() => null) as { data?: T; message?: string | string[] } | null
  if (!response.ok) throw new Error(Array.isArray(result?.message) ? result.message.join(', ') : result?.message ?? 'No fue posible completar la solicitud.')
  return (result?.data ?? result) as T
}

export async function getSession(): Promise<SessionUser> { return (await request<{ user: SessionUser }>('/auth/me')).user }
export async function login(email: string, password: string): Promise<SessionUser> { return (await request<{ user: SessionUser }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })).user }
export async function logout(): Promise<void> { await request('/auth/logout', { method: 'POST' }) }

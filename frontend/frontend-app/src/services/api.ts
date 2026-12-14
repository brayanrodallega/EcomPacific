const env = import.meta.env
export const isDemo = env.VITE_ECO_MODE === 'mock'
const base = (env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')
export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(base + path, init)
  const payload = await response.json().catch(() => null)
  if (!response.ok || payload?.success !== true) {
    throw new ApiError(response.status, typeof payload?.message === 'string' ? payload.message : 'No pudimos completar la solicitud.')
  }
  return payload.data as T
}

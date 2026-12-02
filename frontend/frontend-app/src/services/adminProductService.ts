export interface NewProduct {
  nombre: string
  descripcion?: string
  precio: number
  imagenUrl?: string
  marca?: string
  idCategoria?: number
  stockInicial: number
  stockMinimo?: number
}

const API_URL = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, '')

export async function createProduct(product: NewProduct): Promise<void> {
  const response = await fetch(`${API_URL}/productos`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(product),
  })
  const result = await response.json().catch(() => null) as { message?: string | string[] } | null
  if (!response.ok) {
    throw new Error(Array.isArray(result?.message) ? result.message.join(', ') : result?.message ?? 'No fue posible crear el producto.')
  }
}

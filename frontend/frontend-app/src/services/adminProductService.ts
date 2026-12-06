export type Category = { id: number; nombre: string }
export type NewProduct = {
  nombre: string
  descripcion: string
  idCategoria: number
  imagenUrl: string
  precio: number
  cantidadDisponible: number
  activo: boolean
}
export type AdminProduct = { id: number; nombre: string; precio: number; activo: boolean }
export type AdminProductDetail = AdminProduct & {
  descripcion: string | null
  marca: string | null
  imagenUrl: string | null
  idCategoria: number | null
}
export type ProductChanges = Partial<Pick<NewProduct, 'nombre' | 'descripcion' | 'idCategoria' | 'imagenUrl' | 'precio'> & { marca: string }>
type CreatedProduct = Pick<AdminProduct, 'id' | 'nombre' | 'precio'>

const base = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

export class ProductApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  headers.set('Authorization', 'Bearer ' + token)
  const response = await fetch(base + path, { ...init, headers, cache: 'no-store', signal: AbortSignal.timeout(10000) })
  const result = await response.json().catch(() => null)
  if (!response.ok || result?.success !== true) {
    const message = result?.message
    throw new ProductApiError(response.status, Array.isArray(message) ? message.join(' ') :
      typeof message === 'string' ? message : 'No fue posible completar la solicitud.')
  }
  return result.data as T
}

export function listCategories(token: string) {
  return request<Category[]>('/categorias', token)
}

export function listAdminProducts(token: string) {
  return request<AdminProduct[]>('/productos/admin', token)
}

export function createProduct(token: string, product: NewProduct) {
  return request<CreatedProduct>('/productos', token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(product),
  })
}

export function getAdminProduct(token: string, id: number) {
  return request<AdminProductDetail>('/productos/' + id + '/detalle', token)
}

export function updateProduct(token: string, id: number, changes: ProductChanges) {
  return request<AdminProductDetail>('/productos/' + id, token, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
  })
}

export function updateProductVisibility(token: string, id: number, activo: boolean) {
  return request<AdminProductDetail>('/productos/' + id + '/visibilidad', token, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ activo }),
  })
}

export function isImageUrl(value: string) {
  try { return ['http:', 'https:'].includes(new URL(value).protocol) }
  catch { return false }
}

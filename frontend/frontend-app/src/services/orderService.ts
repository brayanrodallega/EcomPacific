import { api } from './api'

export type OrderSummary = {
  id: number
  codigoSolicitud: string
  nombreComprador: string
  telefonoComprador: string
  total: number
  estado: string
  fechaPedido: string
  fechaActualizacion: string
}

export type OrderLine = {
  idProducto: number
  nombreProducto: string
  precioUnitario: number
  cantidad: number
  subtotal: number
}

export type OrderHistoryEntry = {
  estadoAnterior: string | null
  estadoNuevo: string
  idUsuario: number | null
  fechaCambio: string
}

export type OrderDetail = OrderSummary & {
  detalles: OrderLine[]
  historial: OrderHistoryEntry[]
  transicionesDisponibles: string[]
}

export function listOrders(token: string, signal?: AbortSignal) {
  return api<OrderSummary[]>('/pedidos', {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  })
}

export function getOrder(id: string, token: string, signal?: AbortSignal) {
  return api<OrderDetail>(`/pedidos/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  })
}

export type CreateOrderInput = {
  nombreComprador: string
  telefonoComprador: string
  items: { idProducto: number; cantidad: number }[]
  codigoSolicitud: string
}

export type CreatedOrder = {
  id: number
  codigoSolicitud: string
  estado: string
  total: number
  fechaPedido: string
  detalles: {
    idProducto: number
    nombreProducto: string
    precioUnitario: number
    cantidad: number
    subtotal: number
  }[]
}

export function createOrder(input: CreateOrderInput) {
  return api<CreatedOrder>('/pedidos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
}

export function changeOrderStatus(id: string, estado: string, token: string) {
  return api<OrderDetail>(`/pedidos/${encodeURIComponent(id)}/estado`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ estado }),
  })
}

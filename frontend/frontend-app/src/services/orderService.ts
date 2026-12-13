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

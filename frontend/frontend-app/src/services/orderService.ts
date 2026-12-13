import { api } from './api'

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

export type OrderDetail = {
  id: number
  codigoSolicitud: string
  nombreComprador: string
  telefonoComprador: string
  total: number
  estado: string
  fechaPedido: string
  fechaActualizacion: string
  detalles: OrderLine[]
  historial: OrderHistoryEntry[]
  transicionesDisponibles: string[]
}

export function getOrder(id: string, token: string, signal?: AbortSignal) {
  return api<OrderDetail>(`/pedidos/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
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

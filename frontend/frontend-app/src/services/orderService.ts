import { api } from './api'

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

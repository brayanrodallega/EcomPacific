import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { readSession } from '../services/authService'
import { listOrders } from '../services/orderService'
import type { OrderSummary } from '../services/orderService'
import './AdminOrdersPage.css'

const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const date = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' })
const statusLabels: Record<string, string> = {
  pendiente: 'Pendiente', confirmado: 'Confirmado', preparando: 'En preparación',
  listo: 'Listo para entrega', entregado: 'Entregado', cancelado: 'Cancelado',
}
const labelFor = (status: string) => statusLabels[status.toLowerCase()] ?? status
const formatDate = (value: string) => {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? 'Fecha no disponible' : date.format(parsed)
}

export function AdminOrdersPage() {
  const accessToken = readSession()?.accessToken
  const [view, setView] = useState<{ key: number; orders?: OrderSummary[]; error?: string }>()
  const [refreshKey, setRefreshKey] = useState(0)
  const retry = useCallback(() => setRefreshKey(key => key + 1), [])
  const current = view?.key === refreshKey ? view : undefined
  const orders = current?.orders ?? []

  useEffect(() => {
    const controller = new AbortController()
    if (!accessToken) return () => controller.abort()
    listOrders(accessToken, controller.signal)
      .then(data => { if (!controller.signal.aborted) setView({ key: refreshKey, orders: data }) })
      .catch(reason => {
        if (!controller.signal.aborted) setView({ key: refreshKey, error: reason instanceof Error ? reason.message : 'No pudimos cargar los pedidos.' })
      })
    return () => controller.abort()
  }, [refreshKey, accessToken])

  return <section className="hu-card admin-orders" aria-labelledby="orders-title">
    <div className="admin-orders-heading">
      <div><p className="admin-orders-eyebrow">GESTIÓN DE VENTAS</p><h2 id="orders-title">Pedidos</h2>
        <p className="hu-sub">Consulta los pedidos recibidos y sus datos principales.</p></div>
      <button className="hu-button hu-secondary" type="button" onClick={retry} disabled={!current}>Actualizar</button>
    </div>
    {!accessToken ? <div className="admin-orders-state" role="alert"><p>Tu sesión expiró. Inicia sesión nuevamente para consultar los pedidos.</p></div> : !current ? <p className="admin-orders-state" role="status">Cargando pedidos…</p> : current.error ? <div className="admin-orders-state" role="alert">
      <p>{current.error}</p><button className="hu-button" type="button" onClick={retry}>Reintentar</button>
    </div> : orders.length === 0 ? <div className="admin-orders-state" role="status"><h3>Aún no hay pedidos</h3><p>Cuando se reciban pedidos, aparecerán aquí.</p></div> : <>
      <p className="admin-orders-count" aria-live="polite">{orders.length} {orders.length === 1 ? 'pedido' : 'pedidos'}</p>
      <div className="admin-orders-table-wrap"><table className="admin-orders-table">
        <caption className="sr-only">Pedidos ordenados desde el más reciente</caption>
        <thead><tr><th scope="col">Pedido</th><th scope="col">Fecha</th><th scope="col">Comprador</th><th scope="col">Total</th><th scope="col">Estado</th><th scope="col"><span className="sr-only">Acciones</span></th></tr></thead>
        <tbody>{orders.map(order => <tr key={order.id}>
          <td data-label="Pedido"><span className="admin-order-id">#{order.id}</span><span className="admin-order-code">{order.codigoSolicitud}</span></td>
          <td data-label="Fecha">{formatDate(order.fechaPedido)}</td>
          <td data-label="Comprador">{order.nombreComprador}</td>
          <td data-label="Total" className="admin-order-total">{money.format(order.total)}</td>
          <td data-label="Estado"><span className={`admin-order-status status-${order.estado.toLowerCase()}`}>{labelFor(order.estado)}</span></td>
          <td className="admin-order-action"><Link className="admin-order-link" to={`/admin/pedidos/${order.id}`}>Ver detalle <span aria-hidden="true">→</span></Link></td>
        </tr>)}</tbody>
      </table></div>
    </>}
  </section>
}

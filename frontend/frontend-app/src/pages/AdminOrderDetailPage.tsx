import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../services/api'
import { readSession } from '../services/authService'
import { changeOrderStatus, getOrder } from '../services/orderService'
import type { OrderDetail } from '../services/orderService'
import './AdminOrderDetailPage.css'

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

type ViewState = { id: string; key: number; order?: OrderDetail; error?: string }

export function AdminOrderDetailPage() {
  const { id = '' } = useParams()
  const accessToken = readSession()?.accessToken
  const [view, setView] = useState<ViewState>()
  const [refreshKey, setRefreshKey] = useState(0)
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)
  const [actionError, setActionError] = useState('')
  const current = view?.id === id && view.key === refreshKey ? view : undefined
  const retry = useCallback(() => {
    setActionError('')
    setRefreshKey(key => key + 1)
  }, [])

  useEffect(() => {
    if (!accessToken) return
    const controller = new AbortController()
    getOrder(id, accessToken, controller.signal)
      .then(order => { if (!controller.signal.aborted) setView({ id, key: refreshKey, order }) })
      .catch(reason => {
        if (!controller.signal.aborted) setView({ id, key: refreshKey, error: reason instanceof Error ? reason.message : 'No pudimos cargar el pedido.' })
      })
    return () => controller.abort()
  }, [id, refreshKey, accessToken])

  const order = current?.order
  async function updateStatus(status: string) {
    if (!order || savingRef.current || !order.transicionesDisponibles?.includes(status)) return
    if (status.toLowerCase() === 'cancelado' && !window.confirm('¿Confirmas que deseas cancelar este pedido? Esta acción no se puede deshacer.')) return

    const session = readSession()
    if (!session) {
      setActionError('Tu sesión expiró. Inicia sesión nuevamente para cambiar el estado.')
      return
    }

    savingRef.current = true
    setSaving(true)
    setActionError('')
    try {
      const updated = await changeOrderStatus(id, status, session.accessToken)
      setView({ id, key: refreshKey, order: updated })
    } catch (error) {
      const message = error instanceof ApiError && error.status === 409
        ? 'El pedido cambió o esa transición ya no está disponible. Recarga el detalle para ver su estado actual.'
        : error instanceof Error ? error.message : 'No se pudo actualizar el pedido.'
      setActionError(message)
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  return <section className="hu-card order-detail" aria-labelledby="order-title">
    <Link className="order-back" to="/admin/pedidos">← Volver a pedidos</Link>
    {!accessToken ? <div className="order-detail-state" role="alert"><h2 id="order-title">No pudimos cargar el pedido</h2><p>Tu sesión expiró. Inicia sesión nuevamente para consultar el pedido.</p></div> : !current ? <p role="status">Cargando pedido…</p> : current.error ? <div className="order-detail-state" role="alert">
      <h2 id="order-title">No pudimos cargar el pedido</h2><p>{current.error}</p><button className="hu-button" type="button" onClick={retry}>Reintentar</button>
    </div> : !order ? <p role="status">Cargando pedido…</p> : <>
      <header className="order-heading"><div><p className="order-eyebrow">PEDIDO · #{order.id}</p><h2 id="order-title">Detalle del pedido</h2>
        <p className="order-code">Solicitud {order.codigoSolicitud}</p></div>
        <span className={`admin-order-status status-${order.estado.toLowerCase()}`}>{labelFor(order.estado)}</span></header>
      <dl className="order-summary">
        <div><dt>Comprador</dt><dd>{order.nombreComprador}</dd></div>
        <div><dt>Teléfono de contacto</dt><dd><a href={`tel:${order.telefonoComprador}`}>{order.telefonoComprador}</a></dd></div>
        <div><dt>Fecha del pedido</dt><dd>{formatDate(order.fechaPedido)}</dd></div>
        <div><dt>Total</dt><dd>{money.format(order.total)}</dd></div>
      </dl>
      <section className="order-section" aria-labelledby="order-items-title">
        <h3 id="order-items-title">Productos</h3>
        {order.detalles.length ? <div className="order-detail-table-wrap"><table className="order-detail-table">
          <thead><tr><th scope="col">Producto</th><th scope="col">Cantidad</th><th scope="col">Precio unitario</th><th scope="col">Subtotal</th></tr></thead>
          <tbody>{order.detalles.map((line, index) => <tr key={`${line.idProducto}-${index}`}>
            <td data-label="Producto">{line.nombreProducto}</td><td data-label="Cantidad">{line.cantidad}</td>
            <td data-label="Precio unitario">{money.format(line.precioUnitario)}</td><td data-label="Subtotal">{money.format(line.subtotal)}</td>
          </tr>)}</tbody>
        </table></div> : <p>Este pedido no tiene productos registrados.</p>}
      </section>
      <section className="order-section" aria-labelledby="order-status-title">
        <h3 id="order-status-title">Estado del pedido</h3>
        <p>Estado actual: <strong>{labelFor(order.estado)}</strong></p>
        {order.transicionesDisponibles?.length ? <div className="hu-actions order-transitions" aria-label="Transiciones disponibles">
          {order.transicionesDisponibles.map(status => <button key={status} className={`hu-button${status.toLowerCase() === 'cancelado' ? ' order-cancel' : ''}`} type="button" disabled={saving} onClick={() => void updateStatus(status)}>
            {saving ? 'Actualizando…' : status.toLowerCase() === 'cancelado' ? 'Cancelar pedido' : `Cambiar a ${labelFor(status)}`}
          </button>)}
        </div> : <p className="order-final-state">Este pedido no tiene más cambios de estado disponibles.</p>}
        {actionError && <p className="order-error" role="alert">{actionError} <button className="order-reload" type="button" onClick={retry}>Recargar estado</button></p>}
      </section>

      <section className="order-section" aria-labelledby="order-history-title">
        <h3 id="order-history-title">Historial de estados</h3>
        {order.historial.length ? <ol className="order-history">{order.historial.map((entry, index) => <li key={`${entry.fechaCambio}-${index}`}>
          <span className="order-history-dot" aria-hidden="true"/><div><strong>{entry.estadoAnterior ? `${labelFor(entry.estadoAnterior)} → ` : ''}{labelFor(entry.estadoNuevo)}</strong>
            <time dateTime={entry.fechaCambio}>{formatDate(entry.fechaCambio)}</time></div>
        </li>)}</ol> : <p>Aún no hay cambios de estado registrados.</p>}
      </section>
    </>}
  </section>
}

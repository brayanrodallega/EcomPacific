import { useCallback, useEffect, useState } from 'react'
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

type ViewState = { id: string; order?: OrderDetail; error?: string }

export function AdminOrderDetailPage() {
  const { id = '' } = useParams()
  const [view, setView] = useState<ViewState>()
  const [refreshKey, setRefreshKey] = useState(0)
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState('')
  const current = view?.id === id ? view : undefined
  const order = current?.order

  const reload = useCallback(() => setRefreshKey(key => key + 1), [])

  useEffect(() => {
    const session = readSession()
    if (!session) return
    const controller = new AbortController()
    getOrder(id, session.accessToken, controller.signal)
      .then(data => { if (!controller.signal.aborted) setView({ id, order: data }) })
      .catch(error => {
        if (!controller.signal.aborted) setView({ id, error: error instanceof Error ? error.message : 'No pudimos cargar el pedido.' })
      })
    return () => controller.abort()
  }, [id, refreshKey])

  async function updateStatus(status: string) {
    if (!order || saving) return
    if (status.toLowerCase() === 'cancelado' && !window.confirm('¿Confirmas que deseas cancelar este pedido? Esta acción no se puede deshacer.')) return

    const session = readSession()
    if (!session) {
      setActionError('Tu sesión expiró. Inicia sesión nuevamente para cambiar el estado.')
      return
    }

    setSaving(true)
    setActionError('')
    try {
      const updated = await changeOrderStatus(id, status, session.accessToken)
      setView({ id, order: updated })
    } catch (error) {
      const message = error instanceof ApiError && error.status === 409
        ? 'El pedido cambió o esa transición ya no está disponible. Recarga el detalle para ver su estado actual.'
        : error instanceof Error ? error.message : 'No se pudo actualizar el pedido.'
      setActionError(message)
    } finally {
      setSaving(false)
    }
  }

  return <section className="hu-card order-detail" aria-labelledby="order-title">
    <Link className="hu-sub order-back" to="/admin">← Volver a administración</Link>
    {!current ? <h2 role="status">Cargando pedido…</h2> : current.error ? <>
      <h2 id="order-title">No pudimos cargar el pedido</h2><p role="alert">{current.error}</p>
      <button className="hu-button" type="button" onClick={reload}>Reintentar</button>
    </> : order ? <>
      <div className="order-heading"><div><p className="order-eyebrow">PEDIDO · #{order.id}</p><h2 id="order-title">Detalle del pedido</h2><p className="hu-sub">Solicitud {order.codigoSolicitud}</p></div>
        <span className="order-status" aria-label={`Estado actual: ${labelFor(order.estado)}`}>{labelFor(order.estado)}</span></div>
      <dl className="order-summary">
        <div><dt>Comprador</dt><dd>{order.nombreComprador}</dd></div>
        <div><dt>Teléfono</dt><dd>{order.telefonoComprador}</dd></div>
        <div><dt>Fecha del pedido</dt><dd>{date.format(new Date(order.fechaPedido))}</dd></div>
        <div><dt>Total</dt><dd>{money.format(order.total)}</dd></div>
      </dl>

      <section className="order-section" aria-labelledby="order-items-title">
        <h3 id="order-items-title">Productos</h3>
        <div className="order-table-wrap"><table className="order-table"><thead><tr><th>Producto</th><th>Cantidad</th><th>Precio</th><th>Subtotal</th></tr></thead>
          <tbody>{order.detalles.map(line => <tr key={line.idProducto}><td>{line.nombreProducto}</td><td>{line.cantidad}</td><td>{money.format(line.precioUnitario)}</td><td>{money.format(line.subtotal)}</td></tr>)}</tbody>
        </table></div>
      </section>

      <section className="order-section" aria-labelledby="order-status-title">
        <h3 id="order-status-title">Estado del pedido</h3>
        <p>Estado actual: <strong>{labelFor(order.estado)}</strong></p>
        {order.transicionesDisponibles.length ? <div className="hu-actions order-transitions" aria-label="Transiciones disponibles">
          {order.transicionesDisponibles.map(status => <button key={status} className={`hu-button${status.toLowerCase() === 'cancelado' ? ' order-cancel' : ''}`} type="button" disabled={saving} onClick={() => void updateStatus(status)}>
            {saving ? 'Actualizando…' : status.toLowerCase() === 'cancelado' ? 'Cancelar pedido' : `Cambiar a ${labelFor(status)}`}
          </button>)}
        </div> : <p className="order-final-state">Este pedido no tiene más cambios de estado disponibles.</p>}
        {actionError && <p className="order-error" role="alert">{actionError} <button className="order-reload" type="button" onClick={reload}>Recargar estado</button></p>}
      </section>

      <section className="order-section" aria-labelledby="order-history-title">
        <h3 id="order-history-title">Historial de estados</h3>
        {order.historial.length ? <ol className="order-history">{order.historial.map((entry, index) => <li key={`${entry.fechaCambio}-${index}`}>
          <span className="order-history-dot" aria-hidden="true"/><div><strong>{entry.estadoAnterior ? `${labelFor(entry.estadoAnterior)} → ` : ''}{labelFor(entry.estadoNuevo)}</strong><time dateTime={entry.fechaCambio}>{date.format(new Date(entry.fechaCambio))}</time></div>
        </li>)}</ol> : <p>Aún no hay cambios de estado registrados.</p>}
      </section>
    </> : <h2 role="status">Cargando pedido…</h2>}
  </section>
}

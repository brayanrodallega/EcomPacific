import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Header } from '../components/Header'
import { acceptCartSnapshot, clearCartSnapshot, removeCartLine, setCartQuantity, useCart } from '../services/cartStore'
import type { CartLine } from '../services/cartStore'
import { getProduct } from '../services/productService'
import type { Product } from '../types/product'
import { ApiError, isDemo } from '../services/api'
import { createOrder } from '../services/orderService'
import type { CreatedOrder, CreateOrderInput } from '../services/orderService'
import './CartPage.css'

type Check = { kind: 'ok'; product: Product } | { kind: 'missing' } | { kind: 'failed' }
type Checks = { key: string; attempt: number; byId: Map<string, Check> }
const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', currencyDisplay: 'code' })
const phonePattern = /^[0-9+\-()\s.]{7,30}$/
function newRequestCode() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
type PendingOrder = { payload: CreateOrderInput; snapshot: CartLine[] }
type Confirmation = { order: CreatedOrder; cartResult: ReturnType<typeof clearCartSnapshot> }
const unsaved = 'Se actualizó en esta pestaña, pero el navegador no permitió guardar la selección para la próxima visita.'

function issues(line: CartLine, check: Check | undefined) {
  if (check?.kind !== 'ok') return true
  const product = check.product
  return !product.available || line.quantity > product.availableQuantity ||
    line.unitPrice !== product.price ||
    (line.stockSnapshot !== undefined && line.stockSnapshot !== product.availableQuantity)
}

export function CartPage() {
  const lines = useCart()
  const key = JSON.stringify(lines.map(line => line.id))
  const [attempt, checkAgain] = useState(0)
  const [checks, setChecks] = useState<Checks>()
  const [persistenceMessage, setPersistenceMessage] = useState('')
  const [buyerName, setBuyerName] = useState('')
  const [buyerPhone, setBuyerPhone] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')
  const [confirmation, setConfirmation] = useState<Confirmation>()
  const pendingOrder = useRef<PendingOrder | null>(null)
  const sending = useRef(false)
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false)
  const current = checks?.key === key && checks.attempt === attempt ? checks : undefined
  const total = lines.reduce((sum, line) => {
    const check = current?.byId.get(line.id)
    const price = check?.kind === 'ok' ? check.product.price : line.unitPrice
    return sum + line.quantity * price
  }, 0)
  const requiresReview = lines.some(line => issues(line, current?.byId.get(line.id)))

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending.current || pendingOrder.current || !current || requiresReview || lines.length === 0) return
    const nombreComprador = buyerName.trim()
    const telefonoComprador = buyerPhone.trim()
    if (!nombreComprador || nombreComprador.length > 150) {
      setCheckoutError('Ingresa el nombre de quien recogerá el pedido (máximo 150 caracteres).')
      return
    }
    if (!phonePattern.test(telefonoComprador)) {
      setCheckoutError('Ingresa un teléfono válido de 7 a 30 caracteres.')
      return
    }
    if (lines.length > 50) {
      setCheckoutError('Un pedido puede incluir hasta 50 productos distintos. Quita algunos productos para continuar.')
      return
    }
    const items = lines.map(line => ({ idProducto: Number(line.id), cantidad: line.quantity }))
    if (items.some(item => !Number.isSafeInteger(item.idProducto) || item.idProducto < 1)) {
      setCheckoutError('Uno de los productos del carrito no se puede enviar al servicio de pedidos. Actualiza el catálogo e inténtalo de nuevo.')
      return
    }
    if (isDemo) {
      setCheckoutError('El modo de demostración no registra pedidos reales. Conecta el catálogo con la API para confirmar la compra.')
      return
    }

    const submission = {
      payload: { nombreComprador, telefonoComprador, items, codigoSolicitud: newRequestCode() },
      snapshot: lines.map(line => ({ ...line })),
    }
    pendingOrder.current = submission
    await sendOrder(submission)
  }

  async function sendOrder(submission: PendingOrder) {
    if (sending.current) return
    sending.current = true
    setSubmitting(true)
    setCheckoutError('')
    try {
      const order = await createOrder(submission.payload)
      const cartResult = clearCartSnapshot(submission.snapshot)
      pendingOrder.current = null
      setAwaitingConfirmation(false)
      setConfirmation({ order, cartResult })
    } catch (error) {
      if (error instanceof ApiError && [400, 409].includes(error.status)) {
        pendingOrder.current = null
        setAwaitingConfirmation(false)
        setCheckoutError(error.status === 409
          ? `${error.message} Revisa las existencias y vuelve a validar el carrito.`
          : error.message)
        if (error.status === 409) checkAgain(value => value + 1)
      } else {
        setAwaitingConfirmation(true)
        setCheckoutError('No recibimos la confirmación. Reintenta el pedido original antes de enviar otro. Los cambios del carrito se conservarán.')
      }
    } finally {
      sending.current = false
      setSubmitting(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    const ids = JSON.parse(key) as string[]
    if (!ids.length) return () => controller.abort()
    Promise.all(ids.map(async (id): Promise<[string, Check]> => {
      try {
        const product = await getProduct(id, controller.signal)
        return product ? [id, { kind: 'ok', product }] : [id, { kind: 'missing' }]
      } catch {
        return [id, { kind: 'failed' }]
      }
    })).then(entries => {
      if (!controller.signal.aborted) setChecks({ key, attempt, byId: new Map(entries) })
    })
    return () => controller.abort()
  }, [key, attempt])

  return <div className="hu-screen">
    <Header variant="dashboard" search="" onSearch={() => undefined}/>
    <main className="hu-main wrap">
      <h1>Tu carrito</h1>
      <p className="hu-sub">Revisa los productos y las cantidades antes de continuar.</p>
      {persistenceMessage && <p role="alert">{persistenceMessage}</p>}
      {awaitingConfirmation && !confirmation && <section className="hu-card hu-state" aria-labelledby="pending-order-title">
        <h2 id="pending-order-title">Pedido pendiente de confirmación</h2>
        {checkoutError && <p className="checkout-error" role="alert">{checkoutError}</p>}
        <button className="hu-button" type="button" disabled={submitting} onClick={() => {
          if (pendingOrder.current) void sendOrder(pendingOrder.current)
        }}>{submitting ? 'Consultando pedido…' : 'Reintentar pedido original'}</button>
      </section>}
      {!awaitingConfirmation && checkoutError && <p className="checkout-error" role="alert">{checkoutError}</p>}
      {confirmation ? <section className="hu-card hu-state order-confirmation" aria-labelledby="confirmation-title">
        <p className="order-confirmation-kicker">PEDIDO CONTRAENTREGA</p>
        <h2 id="confirmation-title">Tu pedido quedó registrado</h2>
        <p>Presenta esta identificación al recogerlo en la tienda. El pago se realiza contraentrega; no se ha registrado ningún pago.</p>
        <dl className="order-confirmation-summary">
          <div><dt>Número de pedido</dt><dd>#{confirmation.order.id}</dd></div>
          <div><dt>Código de solicitud</dt><dd>{confirmation.order.codigoSolicitud}</dd></div>
          <div><dt>Estado</dt><dd>{confirmation.order.estado}</dd></div>
          <div><dt>Total confirmado por la tienda</dt><dd>{money.format(confirmation.order.total)}</dd></div>
        </dl>
        {confirmation.order.detalles.length > 0 && <div className="order-confirmation-items"><h3>Resumen confirmado</h3>
          <ul>{confirmation.order.detalles.map((item, index) => <li key={`${item.idProducto}-${index}`}>
            <span>{item.nombreProducto} × {item.cantidad}</span><strong>{money.format(item.subtotal)}</strong>
          </li>)}</ul>
        </div>}
        {confirmation.cartResult === 'changed' && <p role="status">El carrito cambió después del envío del pedido. Conservamos los productos de tu selección actual.</p>}
        {confirmation.cartResult === 'not-persisted' && <p role="alert">El carrito se vació en esta pestaña, pero el navegador no guardó el cambio para la próxima visita.</p>}
        <Link className="hu-button" to="/">Volver al catálogo</Link>
      </section> : lines.length === 0 ? <section className="hu-card hu-state">
        <h2>Tu carrito está vacío</h2>
        <Link className="hu-button" to="/">Volver al catálogo</Link>
      </section> : <div className="cart-layout">
        <section className="hu-card cart-lines" aria-label="Productos del carrito">
          <h2>Productos del carrito</h2>
          {lines.map(line => <CartRow key={`${line.id}:${line.quantity}`} line={line} check={current?.byId.get(line.id)}
            onPersistence={saved => setPersistenceMessage(saved ? '' : unsaved)}
            onRemove={() => setPersistenceMessage(removeCartLine(line.id) ? '' : unsaved)}/>)}
        </section>
        <aside className="hu-card cart-summary">
          <form onSubmit={event => void submitOrder(event)} noValidate>
            <h2>Resumen del pedido</h2>
            <p>Retiro en tienda · Pago contraentrega</p>
            <ul className="checkout-items">{lines.map(line => {
              const check = current?.byId.get(line.id)
              const product = check?.kind === 'ok' ? check.product : undefined
              return <li key={line.id}><span>{product?.name ?? `Producto ${line.id}`} × {line.quantity}</span>
                <strong>{money.format(line.quantity * (product?.price ?? line.unitPrice))}</strong></li>
            })}</ul>
            <p className="checkout-total"><strong>Total estimado: {money.format(total)}</strong></p>
            <p className="checkout-note">El total final se confirma al registrar el pedido.</p>
            <button className="hu-button hu-secondary" type="button" disabled={!current || submitting}
              onClick={() => checkAgain(value => value + 1)}>Revisar precios y existencias</button>
            <p role="status">{!current ? 'Consultando precios y existencias…' : requiresReview
              ? 'Revisa los avisos de los productos para actualizar tu selección.'
              : 'Los precios y existencias coinciden con la consulta actual.'}</p>
            <fieldset className="checkout-fields" disabled={submitting}>
              <legend>Datos para recoger el pedido</legend>
              <label>Nombre de quien recoge
                <input autoComplete="name" maxLength={150} required value={buyerName} onChange={event => { setBuyerName(event.target.value); setCheckoutError('') }}/>
              </label>
              <label>Teléfono de contacto
                <input type="tel" inputMode="tel" autoComplete="tel" minLength={7} maxLength={30} pattern="[0-9+(). -]{7,30}" required value={buyerPhone}
                  onChange={event => { setBuyerPhone(event.target.value); setCheckoutError('') }}/>
              </label>
            </fieldset>
            {isDemo && <p className="checkout-demo-note">Modo de demostración: no se pueden registrar pedidos reales.</p>}
            <button className="hu-button checkout-submit" type="submit" disabled={submitting || awaitingConfirmation || !current || requiresReview || isDemo}>
              {submitting ? 'Confirmando pedido…' : 'Confirmar pedido contraentrega'}
            </button>
            <Link to="/">Seguir comprando</Link>
          </form>
        </aside>
      </div>}
    </main>
  </div>
}

function CartRow({ line, check, onRemove, onPersistence }: {
  line: CartLine
  check?: Check
  onRemove: () => void
  onPersistence: (saved: boolean) => void
}) {
  const [draft, setDraft] = useState(String(line.quantity))
  const [message, setMessage] = useState('')
  const product = check?.kind === 'ok' ? check.product : undefined
  const name = product?.name ?? `Producto ${line.id}`
  const stock = product?.available ? product.availableQuantity : 0
  const priceChanged = product !== undefined && line.unitPrice !== product.price
  const stockChanged = product !== undefined && line.stockSnapshot !== undefined && line.stockSnapshot !== stock
  const available = stock > 0
  const changeNeedsReview = priceChanged || stockChanged

  function saveQuantity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const quantity = Number(draft.trim())
    if (!/^\d+$/.test(draft.trim()) || !Number.isSafeInteger(quantity) || quantity < 1) {
      setMessage('Ingresa una cantidad entera mayor que cero.')
      return
    }
    if (!available || quantity > stock) {
      setMessage(`La cantidad supera las existencias actuales: ${stock}.`)
      return
    }
    const saved = setCartQuantity(line.id, quantity, stock)
    if (saved !== null) onPersistence(saved)
  }

  return <article className="cart-line">
    {product?.image && <img className="cart-line-image" src={product.image} alt={product.imageAlt}/>}
    <div className="cart-line-info">
      <h3>{name}</h3>
      <p>Precio unitario: {money.format(line.unitPrice)}</p>
      <p><strong>Subtotal: {money.format(line.quantity * line.unitPrice)}</strong></p>
      {check?.kind === 'missing' && <p role="alert">Este producto ya no está disponible. Puedes quitarlo del carrito.</p>}
      {check?.kind === 'failed' && <p role="alert">No pudimos comprobar este producto. Pulsa Revisar precios y existencias para reintentar.</p>}
      {product && !available && <p role="alert">Producto agotado. Puedes quitarlo del carrito o revisar más tarde.</p>}
      {available && line.quantity > stock && <p role="alert">Solo quedan {stock} unidades. Ajusta la cantidad para continuar.</p>}
      {changeNeedsReview && <div className="cart-change">
        {priceChanged && product && <p>Precio actualizado: {money.format(product.price)}.</p>}
        {stockChanged && <p>Las existencias cambiaron: quedan {stock} unidades.</p>}
        <p>Revisa el cambio antes de aceptarlo.</p>
        <button className="hu-button hu-secondary" type="button" disabled={!available || line.quantity > stock}
          onClick={() => {
            if (!product) return
            const saved = acceptCartSnapshot(product)
            if (saved !== null) onPersistence(saved)
          }}>Aceptar cambios</button>
      </div>}
      <form className="cart-quantity" onSubmit={saveQuantity} noValidate>
        <label>Cantidad<input type="number" min="1" max={stock || undefined} step="1" disabled={!available}
          value={draft} onChange={event => { setDraft(event.target.value); setMessage('') }}/></label>
        <button className="hu-button hu-secondary" type="submit" disabled={!available}>Actualizar cantidad</button>
        <button className="hu-button hu-secondary" type="button" onClick={onRemove}>Quitar producto</button>
      </form>
      {message && <p role="alert">{message}</p>}
    </div>
  </article>
}

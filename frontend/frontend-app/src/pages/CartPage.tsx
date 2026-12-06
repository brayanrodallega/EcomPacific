import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Header } from '../components/Header'
import { acceptCartSnapshot, removeCartLine, setCartQuantity, useCart } from '../services/cartStore'
import type { CartLine } from '../services/cartStore'
import { getProduct } from '../services/productService'
import type { Product } from '../types/product'
import './CartPage.css'

type Check = { kind: 'ok'; product: Product } | { kind: 'missing' } | { kind: 'failed' }
type Checks = { key: string; attempt: number; byId: Map<string, Check> }
const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', currencyDisplay: 'code' })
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
  const current = checks?.key === key && checks.attempt === attempt ? checks : undefined
  const total = lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0)
  const requiresReview = lines.some(line => issues(line, current?.byId.get(line.id)))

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
      {lines.length === 0 ? <section className="hu-card hu-state">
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
          <h2>Resumen del carrito</h2>
          <p>Recogida en tienda · Pago contraentrega</p>
          <p><strong>Total estimado: {money.format(total)}</strong></p>
          <p>El carrito no reserva inventario ni registra un pedido.</p>
          <button className="hu-button" type="button" disabled={!current}
            onClick={() => checkAgain(value => value + 1)}>Revisar precios y existencias</button>
          <p role="status">{!current ? 'Consultando precios y existencias…' : requiresReview
            ? 'Revisa los avisos de los productos para actualizar tu selección.'
            : 'La selección coincide con los precios y existencias de esta consulta.'}</p>
          <Link to="/">Seguir comprando</Link>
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

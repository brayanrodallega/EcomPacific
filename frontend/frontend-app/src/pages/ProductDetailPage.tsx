import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Header } from '../components/Header'
import { isDemo } from '../services/api'
import { getProduct } from '../services/productService'
import type { Product } from '../types/product'
const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
type Load = { id: string; product?: Product; failed?: boolean }

export function ProductDetailPage() {
  const { id = '' } = useParams()
  const [load, setLoad] = useState<Load>()
  const [attempt, retry] = useState(0)
  const result = load?.id === id ? load : undefined
  const product = result?.product
  useEffect(() => {
    const controller = new AbortController()
    getProduct(id, controller.signal).then(product => {
      if (!controller.signal.aborted) setLoad({ id, product })
    }).catch(() => {
      if (!controller.signal.aborted) setLoad({ id, failed: true })
    })
    return () => controller.abort()
  }, [id, attempt])
  return <div className="hu-screen"><Header variant="dashboard" search="" onSearch={() => undefined}/>
    <main className="hu-main wrap">
      {product ? <>
        <h1>{product.name}</h1><p className="hu-sub">Catálogo / {product.category} / {product.name}</p>
        <section className="hu-card hu-detail">
          <div className="hu-art">{product.image ? <img src={product.image} alt={product.imageAlt} /> : <span className="hu-image-empty">Sin imagen</span>}</div>
          <div className="hu-details"><span className="hu-category">{product.category.toUpperCase()}</span><h2>{product.name}</h2><p className="hu-price">{money.format(product.price)} COP</p><span className={product.available ? 'hu-stock' : 'hu-stock hu-out'}>{product.available ? 'Disponible' : 'Agotado'}</span>
          <p className="hu-description">{product.description}</p>
          <button type="button" className="hu-button" disabled title={product.available ? 'El carrito pertenece a una historia posterior' : 'No hay existencias'}>Agregar al carrito</button>
          <Link className="hu-button hu-secondary" to="/">Volver al catálogo</Link></div>
        </section>
      </> : <section className="hu-card hu-state">{!result ? <h1 role="status">Cargando producto…</h1> : result.failed ? <><h1>No pudimos cargar el producto</h1><button className="hu-button" onClick={() => { setLoad(undefined); retry(attempt + 1) }}>Reintentar</button></> : <h1>Producto no encontrado</h1>}<Link className="hu-button hu-secondary" to="/">Volver al catálogo</Link></section>}
    </main><footer className="hu-footer wrap">EcomPacific {isDemo && '· Datos de demostración'}</footer></div>
}

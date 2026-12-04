import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { readSession } from '../services/authService'
import { createProduct, isImageUrl, listAdminProducts, listCategories, ProductApiError } from '../services/adminProductService'
import type { AdminProduct, Category } from '../services/adminProductService'
import './AdminProductsPage.css'

const initialForm = { nombre: '', descripcion: '', precio: '', imagenUrl: '', idCategoria: '', stock: '0', activo: true }
const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' })
const listPath = '/admin/productos'

export function AdminProductsPage() {
  const location = useLocation()
  const created = (location.state as { created?: AdminProduct } | null)?.created
  const [products, setProducts] = useState<AdminProduct[] | null>(null)
  const [error, setError] = useState('')
  const [attempt, retry] = useState(0)

  useEffect(() => {
    let active = true
    const session = readSession()
    if (session) listAdminProducts(session.accessToken)
      .then(items => { if (active) setProducts(items) })
      .catch(() => { if (active) setError('No se pudo cargar el listado administrativo.') })
    return () => { active = false }
  }, [attempt])

  const rows = products ?? []
  const displayed = created && !rows.some(product => product.id === created.id) ? [created, ...rows] : rows

  return <section className="hu-card admin-products">
    <div className="hu-actions admin-products-heading">
      <h2>Productos</h2><Link className="hu-button" to={listPath + '/nuevo'}>Nuevo producto</Link>
    </div>
    {created && <p role="status">Producto creado: {created.nombre}.</p>}
    {error && <p role="alert">{error} <button type="button" onClick={() => { setError(''); retry(value => value + 1) }}>Reintentar</button></p>}
    {!error && products === null && <p role="status">Cargando productos…</p>}
    {products && displayed.length === 0 && <p>No hay productos registrados.</p>}
    {displayed.length > 0 && <table>
      <thead><tr><th scope="col">Producto</th><th scope="col">Precio</th><th scope="col">Visibilidad</th></tr></thead>
      <tbody>{displayed.map(product => <tr key={product.id}><td>{product.nombre}</td><td>{money.format(product.precio)}</td><td>{product.activo ? 'Activo' : 'Inactivo'}</td></tr>)}</tbody>
    </table>}
  </section>
}

export function NewProductPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState(initialForm)
  const [categories, setCategories] = useState<Category[] | null>(null)
  const [categoryError, setCategoryError] = useState('')
  const [attempt, retry] = useState(0)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    const session = readSession()
    if (session) listCategories(session.accessToken)
      .then(items => { if (active) setCategories(items) })
      .catch(() => { if (active) setCategoryError('No se pudieron cargar las categorías.') })
    return () => { active = false }
  }, [attempt])

  const update = (field: Exclude<keyof typeof initialForm, 'activo'>, value: string) => setForm(current => ({ ...current, [field]: value }))

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setError('')
    const session = readSession()
    if (!session) { setError('Vuelve a iniciar sesión para guardar el producto.'); return }
    const nombre = form.nombre.trim()
    const descripcion = form.descripcion.trim()
    const imagenUrl = form.imagenUrl.trim()
    const precio = Number(form.precio)
    const idCategoria = Number(form.idCategoria)
    const cantidadDisponible = Number(form.stock)
    if (!nombre || !descripcion) { setError('Completa el nombre y la descripción.'); return }
    if (!categories?.some(item => item.id === idCategoria)) { setError('Selecciona una categoría existente.'); return }
    if (!isImageUrl(imagenUrl)) { setError('Ingresa una URL de imagen que empiece por http:// o https://.'); return }
    if (!Number.isFinite(precio) || precio <= 0) { setError('El precio debe ser mayor que cero.'); return }
    if (!form.stock || !Number.isInteger(cantidadDisponible) || cantidadDisponible < 0) { setError('Las existencias deben ser un número entero no negativo.'); return }

    setSubmitting(true)
    try {
      const created = await createProduct(session.accessToken, { nombre, descripcion, imagenUrl, idCategoria, precio, cantidadDisponible, activo: form.activo })
      navigate(listPath, { replace: true, state: { created: { ...created, activo: form.activo } } })
    } catch (reason) {
      if (reason instanceof ProductApiError && (reason.status === 401 || reason.status === 403)) {
        setError('No tienes una sesión administrativa válida. Inicia sesión para guardar.')
      } else if (reason instanceof ProductApiError && reason.status === 404) {
        setError('El servidor aún no ofrece la creación de productos.')
      } else {
        setError(reason instanceof ProductApiError ? reason.message : 'No se pudo confirmar el guardado. Revisa el listado antes de reintentar.')
      }
    } finally { setSubmitting(false) }
  }

  return <section className="hu-card admin-products">
    <Link to={listPath}>← Productos</Link>
    <h2>Nuevo producto</h2>
    <form className="admin-product-form" onSubmit={submit}>
      <label>Nombre del producto<input required maxLength={150} value={form.nombre} onChange={event => update('nombre', event.target.value)}/></label>
      <label>Categoría<select required value={form.idCategoria} disabled={!categories?.length} onChange={event => update('idCategoria', event.target.value)}>
        <option value="">{categories || categoryError ? 'Selecciona una categoría' : 'Cargando categorías…'}</option>
        {categories?.map(category => <option value={category.id} key={category.id}>{category.nombre}</option>)}
      </select></label>
      {categoryError && <p className="admin-product-wide" role="alert">{categoryError} <button type="button" onClick={() => { setCategoryError(''); retry(value => value + 1) }}>Reintentar</button></p>}
      {categories?.length === 0 && <p className="admin-product-wide">No hay categorías disponibles.</p>}
      <label className="admin-product-wide">Descripción<textarea required rows={3} value={form.descripcion} onChange={event => update('descripcion', event.target.value)}/></label>
      <label className="admin-product-wide">URL de imagen<input required type="url" maxLength={500} value={form.imagenUrl} onChange={event => update('imagenUrl', event.target.value)}/></label>
      <label>Precio (COP)<input required type="number" min="0.01" step="0.01" value={form.precio} onChange={event => update('precio', event.target.value)}/></label>
      <label>Existencias<input required type="number" min="0" step="1" value={form.stock} onChange={event => update('stock', event.target.value)}/></label>
      <label>Visibilidad<select value={form.activo ? 'activo' : 'inactivo'} onChange={event => setForm(current => ({ ...current, activo: event.target.value === 'activo' }))}><option value="activo">Activo</option><option value="inactivo">Inactivo</option></select></label>
      {error && <p className="admin-product-wide admin-product-error" role="alert">{error}</p>}
      <div className="hu-actions admin-product-wide"><button className="hu-button" type="submit" disabled={submitting || !categories?.length}>{submitting ? 'Guardando…' : 'Guardar producto'}</button><Link className="hu-button hu-secondary" to={listPath}>Cancelar</Link></div>
    </form>
  </section>
}

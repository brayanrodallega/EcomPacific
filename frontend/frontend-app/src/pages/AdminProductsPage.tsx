import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { readSession } from '../services/authService'
import { createProduct, getAdminProduct, isImageUrl, listAdminProducts, listCategories, ProductApiError, updateProduct, updateProductVisibility } from '../services/adminProductService'
import type { AdminProduct, AdminProductDetail, Category, ProductChanges } from '../services/adminProductService'
import './AdminProductsPage.css'

const initialForm = { nombre: '', descripcion: '', marca: '', precio: '', imagenUrl: '', idCategoria: '', stock: '0', activo: true }
const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' })
const listPath = '/admin/productos'

export function AdminProductsPage() {
  const location = useLocation()
  const notice = location.state as { created?: AdminProduct; updated?: AdminProduct } | null
  const created = notice?.created
  const updated = notice?.updated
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
  const saved = updated ?? created
  const displayed = saved && !rows.some(product => product.id === saved.id) ? [saved, ...rows] : rows

  return <section className="hu-card admin-products">
    <div className="hu-actions admin-products-heading">
      <h2>Productos</h2><Link className="hu-button" to={listPath + '/nuevo'}>Nuevo producto</Link>
    </div>
    {created && <p role="status">Producto creado: {created.nombre}.</p>}
    {updated && <p role="status">Producto actualizado: {updated.nombre}.</p>}
    {error && <p role="alert">{error} <button type="button" onClick={() => { setError(''); retry(value => value + 1) }}>Reintentar</button></p>}
    {!error && products === null && <p role="status">Cargando productos…</p>}
    {products && displayed.length === 0 && <p>No hay productos registrados.</p>}
    {displayed.length > 0 && <table>
      <thead><tr><th scope="col">Producto</th><th scope="col">Precio</th><th scope="col">Visibilidad</th><th scope="col">Acciones</th></tr></thead>
      <tbody>{displayed.map(product => <tr key={product.id}><td>{product.nombre}</td><td>{money.format(product.precio)}</td><td>{product.activo ? 'Activo' : 'Inactivo'}</td>
        <td><Link to={listPath + '/' + product.id + '/editar'} aria-label={'Editar ' + product.nombre}>Editar</Link></td></tr>)}</tbody>
    </table>}
  </section>
}

type ProductFormValues = typeof initialForm

function fromProduct(product: AdminProductDetail): ProductFormValues {
  return {
    ...initialForm,
    nombre: product.nombre,
    descripcion: product.descripcion ?? '',
    marca: product.marca ?? '',
    precio: String(product.precio),
    imagenUrl: product.imagenUrl ?? '',
    idCategoria: String(product.idCategoria ?? ''),
  }
}

export function NewProductPage() {
  return <ProductForm initial={initialForm} />
}

export function EditProductPage() {
  const { id } = useParams()
  const productId = Number(id)

  if (!/^\d+$/.test(id ?? '') || !Number.isSafeInteger(productId) || productId < 1) {
    return <EditUnavailable message="Producto no encontrado." />
  }

  return <EditProductLoader key={productId} id={productId} />
}

function EditUnavailable({ message, retry }: { message: string; retry?: () => void }) {
  return <section className="hu-card admin-products">
    <Link to={listPath}>← Productos</Link>
    <h2>Editar producto</h2>
    <p role="alert">{message} {retry && <button type="button" onClick={retry}>Reintentar</button>}</p>
  </section>
}

function EditProductLoader({ id }: { id: number }) {
  const [product, setProduct] = useState<AdminProductDetail | null>(null)
  const [failure, setFailure] = useState<{ message: string; retry: boolean } | null>(null)
  const [attempt, retry] = useState(0)

  useEffect(() => {
    const session = readSession()
    if (!session) return
    let active = true
    getAdminProduct(session.accessToken, id)
      .then(result => { if (active) setProduct(result) })
      .catch(reason => {
        if (!active) return
        if (reason instanceof ProductApiError && reason.status === 404) {
          setFailure({ message: 'Producto no encontrado.', retry: false })
        } else if (reason instanceof ProductApiError && [401, 403].includes(reason.status)) {
          setFailure({ message: 'Inicia sesión como administrador para editar el producto.', retry: false })
        } else {
          setFailure({ message: 'No se pudo cargar el producto.', retry: true })
        }
      })
    return () => { active = false }
  }, [id, attempt])

  if (failure) return <EditUnavailable message={failure.message} retry={failure.retry
    ? () => { setFailure(null); retry(value => value + 1) }
    : undefined} />

  if (!product) return <section className="hu-card admin-products">
    <Link to={listPath}>← Productos</Link><h2>Editar producto</h2>
    <p role="status">Cargando producto…</p>
  </section>

  return <ProductForm initial={fromProduct(product)} productId={id}
    visibility={<ProductVisibilityForm product={product} />} />
}

function ProductVisibilityForm({ product }: { product: AdminProductDetail }) {
  const [saved, setSaved] = useState(product.activo)
  const [selected, setSelected] = useState(product.activo)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null)

  async function saveVisibility(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || selected === saved) return
    const session = readSession()
    if (!session) {
      setSelected(saved)
      setFeedback({ text: 'Vuelve a iniciar sesión para cambiar la visibilidad.', error: true })
      return
    }
    const message = selected
      ? '¿Activar este producto? Volverá a aparecer en el catálogo público.'
      : '¿Desactivar este producto? Dejará de aparecer en el catálogo público.'
    if (!window.confirm(message)) {
      setSelected(saved)
      return
    }

    setSaving(true)
    setFeedback(null)
    try {
      const updated = await updateProductVisibility(session.accessToken, product.id, selected)
      setSaved(updated.activo)
      setSelected(updated.activo)
      setFeedback({ text: updated.activo ? 'Producto activo.' : 'Producto inactivo.', error: false })
    } catch (reason) {
      setSelected(saved)
      const text = reason instanceof ProductApiError && [401, 403].includes(reason.status)
        ? 'No tienes una sesión administrativa válida. Vuelve a iniciar sesión.'
        : 'No se pudo confirmar el cambio de visibilidad. Si el problema continúa, vuelve al listado y verifica el estado.'
      setFeedback({ text, error: true })
    } finally {
      setSaving(false)
    }
  }

  return <form className="admin-product-form admin-visibility-form" onSubmit={saveVisibility}>
    <label>Visibilidad<select value={selected ? 'activo' : 'inactivo'} disabled={saving}
      onChange={event => { setSelected(event.target.value === 'activo'); setFeedback(null) }}>
      <option value="activo">Activo</option>
      <option value="inactivo">Inactivo</option>
    </select></label>
    <button className="hu-button" type="submit" disabled={saving || selected === saved}>
      {saving ? 'Guardando visibilidad…' : 'Guardar visibilidad'}
    </button>
    {feedback && <p className={feedback.error ? 'admin-product-wide admin-product-error' : 'admin-product-wide'}
      role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
  </form>
}

function ProductForm({ initial, productId, visibility }: {
  initial: ProductFormValues
  productId?: number
  visibility?: ReactNode
}) {
  const editing = productId !== undefined
  const navigate = useNavigate()
  const [form, setForm] = useState(initial)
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

  const update = (field: Exclude<keyof ProductFormValues, 'activo'>, value: string) =>
    setForm(current => ({ ...current, [field]: value }))

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setError('')
    const session = readSession()
    if (!session) { setError('Vuelve a iniciar sesión para guardar el producto.'); return }

    const nombre = form.nombre.trim()
    const descripcion = form.descripcion.trim()
    const marca = form.marca.trim()
    const imagenUrl = form.imagenUrl.trim()
    const precio = Number(form.precio)
    const idCategoria = Number(form.idCategoria)
    const cantidadDisponible = Number(form.stock)
    const changed = (field: Exclude<keyof ProductFormValues, 'activo'>) =>
      form[field].trim() !== initial[field].trim()

    if ((!editing || changed('nombre')) && (!nombre || nombre.length > 150)) {
      setError('Ingresa un nombre de hasta 150 caracteres.'); return
    }
    if (!editing && !descripcion) { setError('Completa la descripción.'); return }
    if (marca.length > 100) { setError('La marca no puede superar los 100 caracteres.'); return }
    if ((!editing || changed('idCategoria')) && !categories?.some(item => item.id === idCategoria)) {
      setError('Selecciona una categoría existente.'); return
    }
    if ((!editing || changed('imagenUrl')) && (imagenUrl.length > 500 || !isImageUrl(imagenUrl))) {
      setError('Ingresa una URL de imagen (http:// o https://) de hasta 500 caracteres.'); return
    }
    if ((!editing || changed('precio')) && (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(form.precio.trim()) || !Number.isFinite(precio) || precio <= 0)) {
      setError('El precio debe ser mayor que cero y tener hasta dos decimales.'); return
    }
    if (!editing && (!form.stock || !Number.isInteger(cantidadDisponible) || cantidadDisponible < 0)) {
      setError('Las existencias deben ser un número entero no negativo.'); return
    }

    const changes: ProductChanges = {}
    if (editing) {
      if (changed('nombre')) changes.nombre = nombre
      if (changed('descripcion')) changes.descripcion = descripcion
      if (changed('marca')) changes.marca = marca
      if (changed('imagenUrl')) changes.imagenUrl = imagenUrl
      if (changed('precio')) changes.precio = precio
      if (changed('idCategoria')) changes.idCategoria = idCategoria
      if (!Object.keys(changes).length) { setError('No hay cambios para guardar.'); return }
    }

    setSubmitting(true)
    try {
      if (productId !== undefined) {
        const updated = await updateProduct(session.accessToken, productId, changes)
        navigate(listPath, { replace: true, state: { updated } })
      } else {
        const created = await createProduct(session.accessToken, { nombre, descripcion, imagenUrl, idCategoria, precio, cantidadDisponible, activo: form.activo })
        navigate(listPath, { replace: true, state: { created: { ...created, activo: form.activo } } })
      }
    } catch (reason) {
      if (reason instanceof ProductApiError && (reason.status === 401 || reason.status === 403)) {
        setError('No tienes una sesión administrativa válida. Inicia sesión para guardar.')
      } else if (reason instanceof ProductApiError && reason.status === 404) {
        setError(editing ? 'El producto ya no está disponible para editar.' : 'El servidor aún no ofrece la creación de productos.')
      } else {
        setError(reason instanceof ProductApiError ? reason.message : 'No se pudo confirmar el guardado. Revisa el listado antes de reintentar.')
      }
    } finally { setSubmitting(false) }
  }

  const currentCategoryMissing = editing && form.idCategoria && !categories?.some(item => String(item.id) === form.idCategoria)

  return <section className="hu-card admin-products">
    <Link to={listPath}>← Productos</Link>
    <h2>{editing ? 'Editar producto' : 'Nuevo producto'}</h2>
    {visibility}
    <form className="admin-product-form" onSubmit={submit} noValidate>
      <label>Nombre del producto<input required maxLength={150} value={form.nombre} onChange={event => update('nombre', event.target.value)}/></label>
      <label>Categoría<select required={!editing} value={form.idCategoria} disabled={!categories?.length} onChange={event => update('idCategoria', event.target.value)}>
        <option value="">{categories || categoryError ? 'Selecciona una categoría' : 'Cargando categorías…'}</option>
        {currentCategoryMissing && <option value={form.idCategoria}>Categoría actual</option>}
        {categories?.map(category => <option value={category.id} key={category.id}>{category.nombre}</option>)}
      </select></label>
      {categoryError && <p className="admin-product-wide" role="alert">{categoryError} <button type="button" onClick={() => { setCategoryError(''); retry(value => value + 1) }}>Reintentar</button></p>}
      {categories?.length === 0 && <p className="admin-product-wide">No hay categorías disponibles.</p>}
      <label className="admin-product-wide">Descripción<textarea required={!editing} rows={3} value={form.descripcion} onChange={event => update('descripcion', event.target.value)}/></label>
      <label className="admin-product-wide">URL de imagen<input required={!editing} type="url" maxLength={500} value={form.imagenUrl} onChange={event => update('imagenUrl', event.target.value)}/></label>
      <label>Precio (COP)<input required type="number" min="0.01" step="0.01" value={form.precio} onChange={event => update('precio', event.target.value)}/></label>
      {editing ? <label>Marca<input maxLength={100} value={form.marca} onChange={event => update('marca', event.target.value)}/></label> : <>
        <label>Existencias<input required type="number" min="0" step="1" value={form.stock} onChange={event => update('stock', event.target.value)}/></label>
        <label>Visibilidad<select value={form.activo ? 'activo' : 'inactivo'} onChange={event => setForm(current => ({ ...current, activo: event.target.value === 'activo' }))}><option value="activo">Activo</option><option value="inactivo">Inactivo</option></select></label>
      </>}
      {error && <p className="admin-product-wide admin-product-error" role="alert">{error}</p>}
      <div className="hu-actions admin-product-wide">
        <button className="hu-button" type="submit" disabled={submitting || (!editing && !categories?.length)}>{submitting ? 'Guardando…' : editing ? 'Guardar cambios' : 'Guardar producto'}</button>
        <Link className="hu-button hu-secondary" to={listPath}>Cancelar</Link>
      </div>
    </form>
  </section>
}

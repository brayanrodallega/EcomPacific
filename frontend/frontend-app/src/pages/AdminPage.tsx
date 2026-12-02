import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, PackagePlus, ShieldCheck } from 'lucide-react'
import { useAuth } from '../state/AuthContext'
import { createProduct } from '../services/adminProductService'

const initialForm = { nombre: '', descripcion: '', precio: '', imagenUrl: '', marca: '', idCategoria: '', stockInicial: '0', stockMinimo: '0' }

export function AdminPage() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(initialForm)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const closeSession = async () => {
    try { await signOut(); navigate('/', { replace: true }) }
    catch { setError('No se pudo cerrar la sesión. Intenta nuevamente.') }
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSubmitting(true)
    try {
      await createProduct({
        nombre: form.nombre.trim(),
        descripcion: form.descripcion.trim() || undefined,
        precio: Number(form.precio),
        imagenUrl: form.imagenUrl.trim() || undefined,
        marca: form.marca.trim() || undefined,
        idCategoria: form.idCategoria ? Number(form.idCategoria) : undefined,
        stockInicial: Number(form.stockInicial),
        stockMinimo: Number(form.stockMinimo),
      })
      setForm(initialForm)
      setSuccess('Producto creado correctamente con su inventario inicial.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No fue posible crear el producto.')
    } finally {
      setSubmitting(false)
    }
  }

  const update = (field: keyof typeof initialForm) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm(current => ({ ...current, [field]: event.target.value }))
  }

  return <main className="admin-page">
    <header className="admin-top"><a href="/" className="dashboard-brand">EcomPacific</a><button onClick={closeSession}><LogOut size={16}/> Cerrar sesión</button></header>
    <section className="admin-welcome">
      <span><ShieldCheck size={15}/> ÁREA PRIVADA</span>
      <h1>Hola, {user?.nombre}.</h1>
      <p>Tu sesión está activa como {user?.rol.toLowerCase()}.</p>
    </section>
    <section className="admin-product-panel">
      <div className="admin-product-heading"><div className="admin-product-icon"><PackagePlus size={21}/></div><div><span>CATÁLOGO</span><h2>Crear producto</h2><p>Registra los datos y el inventario inicial del producto.</p></div></div>
      <form className="product-form" onSubmit={submit}>
        <label>Nombre del producto<input required maxLength={150} value={form.nombre} onChange={update('nombre')} placeholder="Ej. Café de origen" /></label>
        <label>Precio (COP)<input required type="number" min="0" step="0.01" value={form.precio} onChange={update('precio')} placeholder="42000" /></label>
        <label className="product-form-wide">Descripción<textarea rows={3} value={form.descripcion} onChange={update('descripcion')} placeholder="Describe el producto" /></label>
        <label>Marca<input maxLength={100} value={form.marca} onChange={update('marca')} placeholder="Marca (opcional)" /></label>
        <label>ID de categoría<input type="number" min="1" step="1" value={form.idCategoria} onChange={update('idCategoria')} placeholder="Opcional" /></label>
        <label className="product-form-wide">URL de imagen<input type="url" maxLength={500} value={form.imagenUrl} onChange={update('imagenUrl')} placeholder="https://..." /></label>
        <label>Stock inicial<input required type="number" min="0" step="1" value={form.stockInicial} onChange={update('stockInicial')} /></label>
        <label>Stock mínimo<input required type="number" min="0" step="1" value={form.stockMinimo} onChange={update('stockMinimo')} /></label>
        {error && <div className="auth-error product-form-wide" role="alert">{error}</div>}
        {success && <div className="product-success product-form-wide" role="status">{success}</div>}
        <button className="auth-submit product-form-wide" type="submit" disabled={submitting}>{submitting ? 'Guardando…' : 'Crear producto'}</button>
      </form>
    </section>
  </main>
}

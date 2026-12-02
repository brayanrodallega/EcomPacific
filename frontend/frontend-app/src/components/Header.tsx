import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ArrowUpRight, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import { useAuth } from '../state/AuthContext'

interface HeaderProps { search: string; onSearch: (value: string) => void; variant?: 'store' | 'dashboard' }

export function Header({ search, onSearch, variant = 'store' }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, signOut } = useAuth()
  if (variant === 'dashboard') return <header className="dashboard-header"><div className="dashboard-header-inner wrap"><Link to="/" className="dashboard-brand">EcomPacific</Link><nav aria-label="Navegación principal"><NavLink to="/">Catálogo</NavLink><a href="#catalogo">Carrito</a>{user && user.rol !== 'CLIENTE' && <NavLink to="/admin">Administración</NavLink>}{user ? <button className="dashboard-logout" onClick={() => void signOut()}>Cerrar sesión</button> : <NavLink to="/login">Iniciar sesión</NavLink>}</nav></div></header>
  return <header className="site-header">
    <div className="header-main wrap">
      <Link to="/" className="brand" aria-label="EcomPacific, inicio"><span className="brand-mark">e<span>.</span></span><span className="brand-name">ecompacific<small>HOGAR CON CALMA</small></span></Link>
      <nav className={menuOpen ? 'main-nav is-open' : 'main-nav'} aria-label="Navegación principal">
        <NavLink to="/" onClick={() => setMenuOpen(false)}>Tienda</NavLink><a href="#colecciones" onClick={() => setMenuOpen(false)}>Colecciones</a><a href="#nosotros" onClick={() => setMenuOpen(false)}>Nuestra historia</a>
      </nav>
      <label className="search-box"><Search size={17}/><input value={search} onChange={e => onSearch(e.target.value)} placeholder="Busca en la tienda" aria-label="Buscar productos"/><kbd>⌘ K</kbd></label>
      <button className="icon-button cart-button" aria-label="Carrito, 0 productos"><ShoppingBag size={20}/><span className="cart-count">0</span></button>
      <Link className="account-button" to={user && user.rol !== 'CLIENTE' ? '/admin' : '/login'} aria-label={user ? `Cuenta de ${user.nombre}` : 'Iniciar sesión'} title={user ? `Cuenta de ${user.nombre}` : 'Iniciar sesión'}><UserRound size={19}/></Link>
      <button className="icon-button menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}>{menuOpen ? <X/> : <Menu/>}</button>
    </div>
    <div className="announcement"><span>DISEÑO QUE SE SIENTE COMO EN CASA</span><span>Envíos a toda Colombia <ArrowUpRight size={13}/></span></div>
  </header>
}

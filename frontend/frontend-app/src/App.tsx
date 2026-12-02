import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AdminPage } from './pages/AdminPage'
import { CatalogPage } from './pages/CatalogPage'
import { LoginPage } from './pages/LoginPage'
import { ProductDetailPage } from './pages/ProductDetailPage'
import { AuthProvider, useAuth } from './state/AuthContext'
import './App.css'

function AdminRoute() {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <main className="auth-loading">Comprobando sesión…</main>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (user.rol === 'CLIENTE') return <Navigate to="/" replace />
  return <AdminPage />
}

function LoginRoute() {
  const { user, loading } = useAuth()
  if (loading) return <main className="auth-loading">Comprobando sesión…</main>
  return user ? <Navigate to={user.rol === 'CLIENTE' ? '/' : '/admin'} replace /> : <LoginPage />
}

function AppRoutes() {
  return <Routes><Route path="/" element={<CatalogPage/>}/><Route path="/productos/:id" element={<ProductDetailPage/>}/><Route path="/login" element={<LoginRoute/>}/><Route path="/admin" element={<AdminRoute/>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes>
}

export default function App() {
  return <AuthProvider><BrowserRouter><AppRoutes/></BrowserRouter></AuthProvider>
}

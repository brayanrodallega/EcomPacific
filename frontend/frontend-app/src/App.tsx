import { BrowserRouter, HashRouter, Route, Routes } from 'react-router-dom'
import { CartPage } from './pages/CartPage'
import { CatalogPage } from './pages/CatalogPage'
import { ProductDetailPage } from './pages/ProductDetailPage'
import { LoginPage, AdminPage } from './pages/LoginPage'
import { AdminProductsPage, EditProductPage, NewProductPage } from './pages/AdminProductsPage'
import { isDemo } from './services/api'
import './App.css'
import './hu-demo.css'

export default function App() {
  const Router = isDemo ? HashRouter : BrowserRouter

  return (
    <Router>
      <Routes>
        <Route path="/" element={<CatalogPage />} />
        <Route path="/carrito" element={<CartPage />} />
        <Route path="/productos/:id" element={<ProductDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={<AdminPage />}>
          <Route path="productos" element={<AdminProductsPage />} />
          <Route path="productos/nuevo" element={<NewProductPage />} />
          <Route path="productos/:id/editar" element={<EditProductPage />} />
        </Route>
        <Route path="*" element={<CatalogPage />} />
      </Routes>
    </Router>
  )
}

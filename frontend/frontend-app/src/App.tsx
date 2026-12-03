import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { CatalogPage } from './pages/CatalogPage'
import { ProductDetailPage } from './pages/ProductDetailPage'
import { LoginPage, AdminPage } from './pages/LoginPage'
import { AdminProductsPage, NewProductPage } from './pages/AdminProductsPage'
import './App.css'

export default function App() {
  return <BrowserRouter><Routes><Route path="/" element={<CatalogPage/>}/><Route path="/productos/:id" element={<ProductDetailPage/>}/><Route path="/login" element={<LoginPage/>}/><Route path="/admin" element={<AdminPage/>}><Route path="productos" element={<AdminProductsPage/>}/><Route path="productos/nuevo" element={<NewProductPage/>}/></Route><Route path="*" element={<CatalogPage/>}/></Routes></BrowserRouter>
}

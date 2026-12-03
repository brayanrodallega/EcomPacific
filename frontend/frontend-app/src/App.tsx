import { BrowserRouter, HashRouter, Route, Routes } from 'react-router-dom'
import { CatalogPage } from './pages/CatalogPage'
import { ProductDetailPage } from './pages/ProductDetailPage'
import { isDemo } from './services/api'
import './App.css'
import './hu-demo.css'

export default function App() {
  const Router = isDemo ? HashRouter : BrowserRouter
  return <Router><Routes><Route path="/" element={<CatalogPage/>}/><Route path="/productos/:id" element={<ProductDetailPage/>}/><Route path="*" element={<CatalogPage/>}/></Routes></Router>
}

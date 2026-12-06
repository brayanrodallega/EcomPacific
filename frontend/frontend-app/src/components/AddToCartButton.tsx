import { useState } from 'react'
import { addToCart, useCart } from '../services/cartStore'
import type { Product } from '../types/product'

export function AddToCartButton({ product, className }: { product: Product; className: string }) {
  const lines = useCart()
  const [message, setMessage] = useState('')
  const selected = lines.find(line => line.id === product.id)?.quantity ?? 0
  const unavailable = !product.available || product.availableQuantity < 1
  const atLimit = !unavailable && selected >= product.availableQuantity

  function add() {
    const result = addToCart(product)
    if (result === 'added') {
      setMessage(`${product.name} añadido al carrito. No se reserva inventario.`)
    } else if (result === 'not-persisted') {
      setMessage('Añadido sin reserva de inventario. No se pudo guardar la selección para la próxima visita.')
    } else {
      setMessage(result === 'limit' ? 'Ya agregaste todas las unidades disponibles.' : 'No hay existencias para agregar.')
    }
  }

  return <div className="cart-add">
    <button type="button" className={className} onClick={add} disabled={unavailable || atLimit}>
      Agregar al carrito
    </button>
    <div className="cart-add-feedback" role="status">
      {message && <p>{message}</p>}
      {atLimit && <p>Límite de existencias alcanzado.</p>}
    </div>
  </div>
}

import { useSyncExternalStore } from 'react'
import { isDemo } from './api'
import type { Product } from '../types/product'

export type CartLine = Readonly<{ id: string; quantity: number; unitPrice: number; stockSnapshot?: number }>

const storageKey = `ecompacific-cart-${isDemo ? 'demo-' : ''}v1`
const emptyCart: readonly CartLine[] = []
const listeners = new Set<() => void>()

function readCart(): readonly CartLine[] {
  try {
    const data: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? '[]')
    if (!Array.isArray(data)) return emptyCart
    const unique = new Map<string, CartLine>()
    for (const line of data) {
      if (line && typeof line.id === 'string' && line.id.length > 0 &&
        Number.isSafeInteger(line.quantity) && line.quantity > 0 &&
        Number.isFinite(line.unitPrice) && line.unitPrice >= 0 && !unique.has(line.id)) {
        unique.set(line.id, {
          id: line.id, quantity: line.quantity, unitPrice: line.unitPrice,
          ...(Number.isSafeInteger(line.stockSnapshot) && line.stockSnapshot >= 0 ? { stockSnapshot: line.stockSnapshot } : {}),
        })
      }
    }
    return [...unique.values()]
  } catch {
    return emptyCart
  }
}

let lines = readCart()

function emitChange() {
  listeners.forEach(listener => listener())
}

function syncStorage(event: StorageEvent) {
  if (event.storageArea === window.localStorage && (event.key === storageKey || event.key === null)) {
    lines = readCart()
    emitChange()
  }
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener('storage', syncStorage)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) window.removeEventListener('storage', syncStorage)
  }
}

export function useCart() {
  return useSyncExternalStore(subscribe, () => lines, () => emptyCart)
}

type AddResult = 'added' | 'unavailable' | 'limit' | 'not-persisted'

export function addToCart(product: Product): AddResult {
  if (!product.available || product.availableQuantity < 1 ||
      !Number.isSafeInteger(product.availableQuantity) || !Number.isFinite(product.price) || product.price < 0) {
    return 'unavailable'
  }
  const current = lines.find(line => line.id === product.id)
  if ((current?.quantity ?? 0) >= product.availableQuantity) return 'limit'

  const next = current
    ? lines.map(line => line.id === current.id ? { ...line, quantity: line.quantity + 1 } : line)
    : [...lines, { id: product.id, quantity: 1, unitPrice: product.price, stockSnapshot: product.availableQuantity }]

  return saveCart(next) ? 'added' : 'not-persisted'
}

function saveCart(next: readonly CartLine[]) {
  let persisted = true
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(next))
  } catch {
    persisted = false
  }
  lines = next
  emitChange()
  return persisted
}

export function setCartQuantity(id: string, quantity: number, stock: number) {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > stock) return null
  return saveCart(lines.map(line => line.id === id ? { ...line, quantity } : line))
}

export function acceptCartSnapshot(product: Product) {
  const current = lines.find(line => line.id === product.id)
  if (!current || !product.available || current.quantity > product.availableQuantity ||
      !Number.isFinite(product.price) || product.price < 0) return null
  return saveCart(lines.map(line => line.id === product.id
    ? { ...line, unitPrice: product.price, stockSnapshot: product.availableQuantity }
    : line))
}

export function removeCartLine(id: string) {
  return saveCart(lines.filter(line => line.id !== id))
}

export function clearCartSnapshot(snapshot: readonly CartLine[]): 'cleared' | 'changed' | 'not-persisted' {
  const unchanged = lines.length === snapshot.length && lines.every((line, index) => {
    const submitted = snapshot[index]
    return submitted && line.id === submitted.id && line.quantity === submitted.quantity && line.unitPrice === submitted.unitPrice
  })
  if (!unchanged) return 'changed'
  return saveCart(emptyCart) ? 'cleared' : 'not-persisted'
}

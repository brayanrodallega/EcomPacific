export interface Product {
  id: string
  name: string
  category: string
  price: number
  available: boolean
  availableQuantity: number
  description: string
  image: string
  imageAlt: string
  tag?: string
}

import type { Product } from '../types/product'
import { api, ApiError, isDemo } from './api'
import cafeArt from '../assets/cafe-pacifico.svg'

// Clearly labeled illustrative content used until a real product API is available.
const demoProducts: Product[] = [
  { id: 'cafe-pacifico', name: 'Café del Pacífico', category: 'Despensa', price: 28000, available: true, availableQuantity: 5, description: 'Café tostado de origen local · Bolsa de 250 g', image: cafeArt, imageAlt: 'Ilustración de una bolsa de café' },

  { id: 'demo-01', name: 'Sofá Nórdico', category: 'Sala', price: 2490000, available: true, availableQuantity: 5, description: 'Un sofá de líneas limpias y proporciones cómodas, pensado para convertirse en el centro de tu sala.', image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=85', imageAlt: 'Sofá contemporáneo en sala luminosa', tag: 'Favorito' },
  { id: 'demo-02', name: 'Silla Arco', category: 'Comedor', price: 689000, available: true, availableQuantity: 5, description: 'Silueta envolvente y acabados cálidos para acompañar tus comidas de todos los días.', image: 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=900&q=85', imageAlt: 'Silla de diseño de madera y tapizado claro' },
  { id: 'demo-03', name: 'Mesa Roble', category: 'Comedor', price: 1890000, available: true, availableQuantity: 5, description: 'Una mesa de comedor versátil con espacio para compartir sin prisa.', image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85', imageAlt: 'Comedor moderno con mesa de madera' },
  { id: 'demo-04', name: 'Lámpara Serena', category: 'Iluminación', price: 429000, available: false, availableQuantity: 0, description: 'Luz suave y ambiente acogedor para tus rincones favoritos.', image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=85', imageAlt: 'Lámpara de mesa encendida en un espacio acogedor', tag: 'Agotado' },
  { id: 'demo-05', name: 'Butaca Brisa', category: 'Sala', price: 1290000, available: true, availableQuantity: 5, description: 'Un asiento generoso para leer, descansar y hacer una pausa.', image: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=900&q=85', imageAlt: 'Butaca tapizada de diseño contemporáneo' },
  { id: 'demo-06', name: 'Mesa de noche Alba', category: 'Dormitorio', price: 549000, available: true, availableQuantity: 5, description: 'Un complemento funcional de acabado natural para acompañar tu descanso.', image: 'https://images.unsplash.com/photo-1499933374294-4584851497cc?auto=format&fit=crop&w=900&q=85', imageAlt: 'Mueble auxiliar de madera junto a una cama' },
  { id: 'demo-07', name: 'Aparador Costa', category: 'Almacenamiento', price: 2190000, available: true, availableQuantity: 5, description: 'Almacenamiento práctico con una presencia serena y materiales cálidos.', image: 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=900&q=85', imageAlt: 'Aparador de madera en interior luminoso' },
  { id: 'demo-08', name: 'Espejo Horizonte', category: 'Decoración', price: 379000, available: true, availableQuantity: 5, description: 'Una pieza sencilla que aporta luz y amplitud a cualquier espacio.', image: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=900&q=85', imageAlt: 'Espejo decorativo en habitación de tonos neutros' },
]

type ApiProduct = { id: number; nombre: string; imagenUrl: string | null; precio: number; disponible: boolean; activo?: boolean; cantidadDisponible?: number; descripcion?: string | null; categoria?: string | null }
function toProduct(data: ApiProduct): Product {
  const stock = data.cantidadDisponible
  const availableQuantity = typeof stock === 'number' && Number.isSafeInteger(stock) && stock > 0 ? stock : 0
  return { id: String(data.id), active: data.activo !== false, name: data.nombre, category: data.categoria ?? 'Productos', price: Number(data.precio), available: data.disponible === true, availableQuantity, description: data.descripcion ?? 'Este producto no cuenta con una descripción.', image: data.imagenUrl ?? '', imageAlt: data.nombre }
}
export async function getProducts(): Promise<Product[]> {
  if (isDemo) return demoProducts
  // The public endpoint should already omit inactive items. Keep this guard for
  // API responses that include the visibility flag so those never enter the catalog.
  return (await api<ApiProduct[]>('/productos')).filter(product => product.activo !== false).map(toProduct)
}
export async function getProduct(id: string, signal?: AbortSignal): Promise<Product | undefined> {
  if (isDemo) return demoProducts.find((item) => item.id === id)
  if (!/^[1-9]\d*$/.test(id)) return undefined
  try {
    return toProduct(await api<ApiProduct>('/productos/' + encodeURIComponent(id), { signal }))
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return undefined
    throw e
  }
}

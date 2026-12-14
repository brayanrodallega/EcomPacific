# HU-08 — Contrato de catálogo y disponibilidad para el carrito

## Alcance

Se validaron los endpoints públicos existentes:

```text
GET /api/productos
GET /api/productos/:id
```

No se agregó un endpoint de pedidos ni se reserva inventario. El carrito solo
necesita leer estos datos; la reserva y el registro de pedidos pertenecen a una
historia posterior.

## Ajuste realizado

El único dato que faltaba para el carrito era la **cantidad disponible**. Los
endpoints ya devolvían `id`, `precio` y el booleano `disponible`, pero no el
número de unidades.

Se agregó `cantidadDisponible` a `ProductoRespuestaDto`, que es la clase base
tanto del listado de catálogo como del detalle. El valor se calcula sumando las
existencias de todos los almacenes del producto.

Archivo modificado:

- `backend/src/modules/productos/dto/producto-respuesta.dto.ts`

## Contrato del catálogo

`GET /api/productos`

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | entero | Identificador del producto |
| `nombre` | texto | Nombre del producto |
| `imagenUrl` | texto o `null` | URL de la imagen |
| `precio` | número | Precio en COP |
| `cantidadDisponible` | entero | Unidades disponibles en todos los almacenes |
| `disponible` | booleano | `true` si está activo y tiene existencias |

Ejemplo:

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "nombre": "Teclado Mecánico RGB",
      "imagenUrl": "https://images.unsplash.com/photo-1587829741301-dc798b83add3",
      "precio": 240000,
      "cantidadDisponible": 15,
      "disponible": true
    }
  ],
  "timestamp": "2026-12-04T21:30:00.000Z",
  "path": "/api/productos"
}
```

## Contrato del detalle

`GET /api/productos/:id`

Incluye los mismos campos del catálogo más la descripción y la categoría:

```json
{
  "success": true,
  "data": {
    "id": 1,
    "nombre": "Teclado Mecánico RGB",
    "imagenUrl": "https://images.unsplash.com/photo-1587829741301-dc798b83add3",
    "precio": 240000,
    "cantidadDisponible": 15,
    "disponible": true,
    "descripcion": "Teclado switches red con iluminación RGB personalizable y cable extraíble",
    "idCategoria": 1,
    "categoria": "Tecnología"
  },
  "timestamp": "2026-12-04T21:30:00.000Z",
  "path": "/api/productos/1"
}
```

## Comportamiento de inactivos y agotados

| Estado | Catálogo `GET /api/productos` | Detalle `GET /api/productos/:id` |
|---|---|---|
| Activo con existencias | Aparece con `disponible: true` | `200` con `disponible: true` |
| Activo sin existencias | Aparece con `cantidadDisponible: 0` y `disponible: false` | `200` con `disponible: false` |
| Inactivo | No aparece | `404` |

El carrito puede usar `cantidadDisponible` para limitar la cantidad que el
usuario puede agregar. Un producto agotado sigue visible en el catálogo, pero
no debe permitir agregar unidades.

## Pruebas automatizadas

```text
npm test -- --runInBand
```

```text
PASS src/modules/productos/dto/producto-respuesta.dto.spec.ts
PASS src/modules/productos/dto/actualizar-existencias.dto.spec.ts
PASS src/modules/productos/services/productos.service.spec.ts
PASS src/modules/productos/dto/actualizar-visibilidad.dto.spec.ts

Test Suites: 4 passed, 4 total
Tests:       20 passed, 20 total
```

Para HU-08 se cubren:

- `id`, `precio` y `cantidadDisponible` en la respuesta.
- Producto activo con stock: `disponible: true`.
- Producto activo sin stock: `cantidadDisponible: 0` y `disponible: false`.
- Suma de existencias de varios almacenes.
- Producto inactivo con stock: `disponible: false`.

## Pruebas manuales contra la API

Servidor con `npm run build` y `PORT=3002 node dist/src/main`. Base de datos
`ecompacific`, producto `1` (Teclado Mecánico RGB, precio 240000, stock 15).

| # | Caso | Resultado esperado | Resultado obtenido |
|---:|---|---|---|
| 1 | Catálogo público | `id`, `precio` y `cantidadDisponible` presentes | `id=1`, `precio=240000`, `cantidadDisponible=15` ✅ |
| 2 | Detalle público | Los mismos datos | `id=1`, `precio=240000`, `cantidadDisponible=15` ✅ |
| 3 | Agotar el producto (stock 0) | Catálogo lo muestra agotado | Presente, `cantidadDisponible=0`, `disponible=false` ✅ |
| 4 | Detalle con stock 0 | `200` con `disponible=false` | `200`, `false` ✅ |
| 5 | Desactivar el producto | Catálogo sin el producto | `0` apariciones ✅ |
| 6 | Detalle de producto inactivo | `404` | `404` ✅ |
| 7 | Restaurar visibilidad y stock | Producto visible con stock 15 | Presente, `disponible=true` ✅ |
| 8 | `GET /api/pedidos` | No existe | `404` ✅ |

## Conclusión

La HU-08 cumple lo pedido:

- Se validaron los endpoints públicos existentes.
- El catálogo y el detalle exponen `id`, `precio` y `cantidadDisponible`.
- Los inactivos no aparecen y su detalle responde `404`.
- Los agotados siguen visibles pero con `disponible: false`.
- No se agregó endpoint de pedidos ni reserva de inventario.
- El único ajuste fue agregar `cantidadDisponible`, el dato imprescindible para
  el carrito.

# HU-09 — Precios y disponibilidad vigente para revisar el carrito

## Alcance

Se verificó que el frontend pueda consultar por ID el **precio** y las
**existencias vigentes** usando la API pública de catálogo. No se agregaron
endpoints ni campos nuevos: el contrato de la HU-08 ya contiene todo lo
necesario.

```text
GET /api/productos
GET /api/productos/:id
```

Depende de la HU-08 (#26), que agregó `cantidadDisponible` al DTO público.

## Contrato consultado por ID

`GET /api/productos/:id`

| Campo | Tipo | Uso en el carrito |
|---|---|---|
| `id` | entero | Identificar el producto del renglón |
| `precio` | número | Precio unitario vigente en COP |
| `cantidadDisponible` | entero | Máximo que se puede pedir |
| `disponible` | booleano | `true` si está activo y tiene existencias |

Ejemplo real del producto `1`:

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
  "timestamp": "2026-12-05T03:21:42.729Z",
  "path": "/api/productos/1"
}
```

El catálogo (`GET /api/productos`) devuelve los mismos campos de precio y
disponibilidad para cada producto activo, sin la descripción ni la categoría.

## Comportamiento ante cambios

| Situación | Respuesta de la API | Qué debe hacer el carrito |
|---|---|---|
| Cambio de precio | Cada consulta devuelve el `precio` vigente; no hay historial ni versión del precio | Reconsultar antes de confirmar y comparar con el precio guardado. Si cambió, informar y pedir confirmación al comprador |
| Stock insuficiente | `cantidadDisponible` refleja las unidades reales del momento | Si la cantidad del carrito supera `cantidadDisponible`, avisar y pedir al comprador que ajuste la cantidad antes de continuar, sin recortarla automáticamente |
| Producto agotado | Sigue en el catálogo con `cantidadDisponible: 0` y `disponible: false` | No permitir agregar ni confirmar ese renglón; ofrecer quitarlo |
| Producto inactivo | No aparece en el catálogo y su detalle responde `404` | Informar que ya no está disponible y ofrecer quitarlo |
| Producto eliminado o inexistente | El detalle responde `404` | Informar que ya no está disponible y ofrecer quitarlo |

Notas:

- No existe un endpoint de eliminación de productos. El caso "eliminado" se
  cubre con un ID inexistente (`404`).
- La API no reserva unidades al consultar. Entre la consulta y la confirmación
  el stock puede cambiar; por eso el frontend debe reconsultar justo antes de
  confirmar el pedido.

## El carrito no crea pedidos ni reserva inventario

- No existe un endpoint de pedidos: `GET /api/pedidos` responde `404`.
- Consultar el catálogo y el detalle no modifica el inventario. Se hicieron 10
  consultas públicas seguidas y el stock del producto `1` permaneció en `15`.
- La reserva y el descuento de inventario pertenecen a la historia de
  confirmación del pedido, que todavía no está implementada.

## Pruebas automatizadas

```text
npm test -- --runInBand
```

```text
PASS src/modules/productos/dto/producto-respuesta.dto.spec.ts
PASS src/modules/productos/services/productos.service.spec.ts
PASS src/modules/productos/dto/actualizar-existencias.dto.spec.ts
PASS src/modules/productos/dto/actualizar-visibilidad.dto.spec.ts

Test Suites: 4 passed, 4 total
Tests:       25 passed, 25 total
```

Estas pruebas ya cubren el contrato público usado por el carrito:

- `id`, `precio` y `cantidadDisponible` presentes en catálogo y detalle.
- Producto activo con stock: `disponible: true`.
- Producto activo sin stock: `cantidadDisponible: 0` y `disponible: false`.
- Producto inactivo: fuera del catálogo y `404` en detalle.
- Suma de existencias de varios almacenes.

## Pruebas manuales contra la API

Servidor con `npm run build` y `PORT=3002 node dist/src/main`. Base de datos
`ecompacific`, producto `1` (Teclado Mecánico RGB, precio 240000, stock 15) y
producto `2` para el caso inactivo.

| # | Caso | Resultado esperado | Resultado obtenido |
| ---: | --- | --- | --- |
| 1 | Consulta por ID | `id`, `precio` y `cantidadDisponible` presentes | `id=1`, `precio=240000`, `cantidadDisponible=15`, `disponible=true` ✅ |
| 2 | Cambio de precio a 250000 | Detalle y catálogo muestran el precio nuevo | Detalle `250000`, catálogo `250000` ✅ |
| 3 | Restaurar precio a 240000 | Detalle y catálogo vuelven al precio original | `240000` en ambos ✅ |
| 4 | Stock insuficiente (stock 2, carrito pide 5) | `cantidadDisponible=2` | `cantidadDisponible=2`, `disponible=true` ✅ |
| 5 | Producto agotado (stock 0) | Catálogo y detalle con `cantidadDisponible=0` y `disponible=false` | Catálogo y detalle en `0`/`false` ✅ |
| 6 | Producto inactivo | Fuera del catálogo y `404` en detalle | Ausente del catálogo, detalle `404` ✅ |
| 7 | Producto inexistente (`999999`) | `404` en detalle | `404` ✅ |
| 8 | `GET /api/pedidos` | No existe | `404` ✅ |
| 9 | Consultas repetidas no descuentan stock | Stock igual antes y después | `15` antes y `15` después ✅ |
| 10 | Estado final restaurado | Producto 1 activo, precio 240000, stock 15 | `activo=true`, `precio=240000`, `stock=15` ✅ |

## Recomendaciones para el frontend

1. Guardar en el carrito `id`, `precio` y `cantidadDisponible` como una
   **instantánea** de la consulta.
2. Al abrir o revisar el carrito, reconsultar `GET /api/productos/:id` por cada
   renglón.
3. Comparar precio y disponibilidad con la instantánea:
   - Si el precio cambió, mostrar el valor nuevo y pedir confirmación.
   - Si la cantidad supera `cantidadDisponible`, avisar y pedir ajuste, sin cambiarla automáticamente.
   - Si el detalle responde `404`, avisar y ofrecer quitar el renglón.
4. Reconsultar una vez más justo antes de confirmar el pedido.
5. No descontar existencias localmente: el carrito es solo una vista previa.

## Conclusión

La tarea de backend #118 se verifica sin cambios de código:

- La API pública permite consultar por ID el precio y las existencias vigentes.
- Se documentó el comportamiento ante cambio de precio, stock insuficiente,
  agotado, inactivo y eliminado.
- Se confirmó que revisar el carrito no crea pedidos ni reserva o descuenta
  inventario.
- El contrato de la HU-08 es suficiente; no hizo falta agregar campos.

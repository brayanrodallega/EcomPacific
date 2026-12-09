# HU-12 — Transiciones de estado, auditoría y restitución de stock

## Alcance

Se agregó el cambio administrativo de estado:

```text
PATCH /api/pedidos/:id/estado
```

Solo un administrador autenticado puede ejecutarlo. Cada cambio valida la
transición, actualiza el pedido, registra la auditoría y, al cancelar, restituye
el inventario una sola vez.

## Transiciones permitidas

| Estado actual | Estado destino permitido |
|---|---|
| `pendiente` | `confirmado`, `cancelado` |
| `confirmado` | `entregado`, `cancelado` |
| `entregado` | Ninguno (estado terminal) |
| `cancelado` | Ninguno (estado terminal) |

Cualquier otro intento responde `409`. Por ejemplo:

- `pendiente → entregado` no está permitido: primero hay que confirmar.
- `entregado → cancelado` no está permitido porque el pedido ya se entregó.
- `cancelado → cancelado` no está permitido y evita restituir stock dos veces.
- El destino `pendiente` se rechaza con `400` porque no es un estado al que se
  pueda volver.

## Contrato de la petición

`PATCH /api/pedidos/:id/estado` — requiere token de administrador.

```json
{
  "estado": "confirmado"
}
```

`estado` debe ser `confirmado`, `entregado` o `cancelado`. Campos extra se
rechazan por el `ValidationPipe` global.

## Contrato de la respuesta

`200 OK` con el pedido actualizado, sus líneas y el historial completo en orden
cronológico:

```json
{
  "success": true,
  "data": {
    "id": 20,
    "codigoSolicitud": "c0000001-0001-4001-8001-000000000001",
    "nombreComprador": "Comprador HU12",
    "telefonoComprador": "3001112233",
    "total": 720000,
    "estado": "confirmado",
    "fechaPedido": "2026-12-09T20:00:00.000Z",
    "fechaActualizacion": "2026-12-09T20:01:00.000Z",
    "detalles": [
      {
        "idProducto": 1,
        "nombreProducto": "Teclado Mecánico RGB",
        "precioUnitario": 240000,
        "cantidad": 3,
        "subtotal": 720000
      }
    ],
    "historial": [
      {
        "estadoAnterior": null,
        "estadoNuevo": "pendiente",
        "idUsuario": null,
        "fechaCambio": "2026-12-09T20:00:00.000Z"
      },
      {
        "estadoAnterior": "pendiente",
        "estadoNuevo": "confirmado",
        "idUsuario": 1,
        "fechaCambio": "2026-12-09T20:01:00.000Z"
      }
    ]
  },
  "timestamp": "2026-12-09T20:01:00.500Z",
  "path": "/api/pedidos/20/estado"
}
```

## Reglas de negocio

- La transición se valida dentro de una transacción con
  `SELECT ... FOR UPDATE` sobre el pedido.
- El cambio de estado y el registro de auditoría se guardan en la misma
  transacción.
- La auditoría guarda `estadoAnterior`, `estadoNuevo`, `idUsuario` del
  administrador y `fechaCambio`.
- Al cancelar desde `pendiente` o `confirmado`, se suman de nuevo las cantidades
  de cada línea al inventario del producto.
- La restitución la realiza `InventarioService.restituir`, el mismo módulo que
  usa la creación para reservar. `PedidoRepository` no vuelve a implementar el
  acceso al inventario.
- La restitución se hace bloqueando también las filas de inventario con
  `FOR UPDATE`.
- Como `cancelado` es terminal y la fila del pedido está bloqueada, dos
  cancelaciones simultáneas no pueden restituir el stock dos veces: una responde
  `200` y la otra `409`.
- El stock restituido se suma al inventario de menor `idInventario` de cada
  producto, que es el mismo orden que usa la creación para descontar.
- Si un producto del pedido ya no tiene fila de inventario, la cancelación
  responde `409` y no se aplica ningún cambio.

## Errores

| Situación | Estado | Mensaje |
|---|---|---|
| Sin token | `401` | `Token inválido o expirado` |
| Rol distinto de administrador | `403` | `No tienes permisos para acceder a este recurso` |
| Estado destino inválido o ausente | `400` | Error de validación |
| Pedido inexistente | `404` | `El pedido con ID X no existe` |
| Transición no permitida o estado terminal | `409` | `No se puede cambiar el pedido de X a Y` |
| Inventario no disponible para restituir | `409` | `No se pudo restituir el inventario del producto X` |

## Pruebas automatizadas

```text
npm test -- --runInBand
```

```text
PASS src/modules/pedidos/dto/cambiar-estado-pedido.dto.spec.ts
PASS src/modules/inventario/services/inventario.service.spec.ts
PASS src/modules/pedidos/services/pedidos.service.spec.ts
PASS src/modules/pedidos/dto/crear-pedido.dto.spec.ts
PASS src/modules/productos/services/productos.service.spec.ts
PASS src/modules/productos/dto/actualizar-existencias.dto.spec.ts
PASS src/modules/productos/dto/actualizar-visibilidad.dto.spec.ts
PASS src/modules/productos/dto/producto-respuesta.dto.spec.ts

Test Suites: 8 passed, 8 total
Tests:       70 passed, 70 total
```

Pruebas nuevas de HU-12:

- DTO: acepta `confirmado`, `entregado` y `cancelado`; rechaza `pendiente`,
  estados inexistentes, petición sin estado y campos extra.
- Servicio: devuelve el pedido actualizado con historial, `404` si no existe,
  `409` por transición inválida y `409` si no se puede restituir el inventario.
- Inventario: `restituir` devuelve la cantidad al almacén, agrupa las líneas del
  mismo producto y rechaza la operación si el producto no tiene inventario.

## Pruebas manuales contra la API

Servidor con `npm run build` y `PORT=3002 node dist/src/main`. Base `ecompacific`
con el producto 1 en stock 15. Se usó el administrador `id = 1` y se creó un
usuario `CLIENTE` temporal para comprobar el `403`.

| # | Caso | Resultado esperado | Resultado obtenido |
| ---: | --- | --- | --- |
| 1 | `PATCH` sin token | `401` | `401 Token inválido o expirado` ✅ |
| 2 | `PATCH` con rol `CLIENTE` | `403` | `403 No tienes permisos...` ✅ |
| 3 | Destino `pendiente` | `400` | `400 El estado debe ser confirmado, entregado o cancelado` ✅ |
| 4 | `pendiente → entregado` | `409` | `409 No se puede cambiar de pendiente a entregado` ✅ |
| 5 | `pendiente → confirmado` | `200`, historial 2 | `200`, estado `confirmado`, historial 2 ✅ |
| 6 | Auditoría | `pendiente → confirmado`, usuario 1 | `anterior=pendiente`, `usuario=1` ✅ |
| 7 | `confirmado → entregado` | `200`, historial 3 | `200`, estado `entregado`, historial 3 ✅ |
| 8 | `entregado → cancelado` | `409` y stock intacto | `409`, stock 12 (sin cambios) ✅ |
| 9 | Cancelar desde `pendiente` (2 unidades) | `200` y stock +2 | `200`, estado `cancelado`, stock 12 ✅ |
| 10 | Cancelar dos veces | `409` y stock sin cambios | `409`, stock 12 ✅ |
| 11 | Cancelar desde `confirmado` (2 unidades) | `200` y stock +2 | `200`, estado `cancelado`, stock 12 ✅ |
| 12 | Dos cancelaciones simultáneas (1 unidad) | `200/409`, restitución única | `200/409`, stock 12 e historial 2 ✅ |
| 13 | Pedido inexistente | `404` | `404 El pedido con ID 999999 no existe` ✅ |
| 14 | Limpieza | Sin pedidos de prueba y stock 15 | 0 pedidos y stock 15 ✅ |

## Pendiente

- HU-13 (catálogo con búsqueda y filtros) queda como tarea independiente.
- Reconciliar el esquema de pedidos con la tarea de base de datos #133 cuando
  esté disponible.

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

Los estados y sus transiciones no están escritos en el código: se leen de las
tablas `estado_pedido` y `transicion_estado_pedido`. La migración
`20261210000000-estados-pedido.js` las crea con estos valores iniciales:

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
- Volver a `pendiente` responde `409` porque ninguna transición llega a ese
  estado.
- Un estado que no existe en `estado_pedido` (por ejemplo `enviado`) responde
  `400`.

## Estados y transiciones en la base de datos

| Tabla | Columnas | Uso |
|---|---|---|
| `estado_pedido` | `idEstadoPedido`, `nombre` (único) | Catálogo de estados |
| `transicion_estado_pedido` | `idTransicion`, `idEstadoOrigen`, `idEstadoDestino` (par único) | Cambios permitidos |
| `pedido` | `idEstadoPedido` → `estado_pedido` | Estado actual del pedido |
| `historial_estado_pedido` | `idEstadoAnterior`, `idEstadoNuevo` → `estado_pedido` | Auditoría |

- Para permitir un cambio nuevo basta con insertar una fila en
  `transicion_estado_pedido`; no hay que tocar el código.
- En el código solo quedan dos nombres con significado propio: `pendiente`
  (estado con el que nace un pedido) y `cancelado` (dispara la restitución de
  stock).
- La migración es idempotente y convierte los datos existentes: el texto de
  `pedido.estado`, `historial_estado_pedido.estadoAnterior` y `estadoNuevo` se
  reemplaza por la llave del estado correspondiente. Si encuentra un estado que
  no existe en el catálogo, se detiene sin borrar nada. Su `down()` devuelve las
  columnas de texto con sus valores.
- La API no cambia: los estados se siguen enviando y devolviendo por nombre.

## Contrato de la petición

`PATCH /api/pedidos/:id/estado` — requiere token de administrador.

```json
{
  "estado": "confirmado"
}
```

`estado` es el nombre de un estado registrado en `estado_pedido`. Se eliminan
los espacios y se convierte a minúsculas antes de validar (`" Confirmado "` se
interpreta como `confirmado`). Campos extra se rechazan por el
`ValidationPipe` global.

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
    ],
    "transicionesDisponibles": ["entregado", "cancelado"]
  },
  "timestamp": "2026-12-09T20:01:00.500Z",
  "path": "/api/pedidos/20/estado"
}
```

### Transiciones disponibles

`GET /api/pedidos/:id` y la respuesta de `PATCH /api/pedidos/:id/estado`
incluyen `transicionesDisponibles`: los estados a los que el pedido puede pasar
desde su estado actual, leídos de `transicion_estado_pedido`. El panel
administrativo los usa para mostrar solo las acciones válidas, sin tener las
reglas copiadas en el frontend.

| Estado actual | `transicionesDisponibles` |
| --- | --- |
| `pendiente` | `["confirmado", "cancelado"]` |
| `confirmado` | `["entregado", "cancelado"]` |
| `entregado` | `[]` |
| `cancelado` | `[]` |

La lista vacía indica un estado final. El listado `GET /api/pedidos` y la
respuesta pública de `POST /api/pedidos` no incluyen este campo. El backend
sigue validando cada cambio aunque el frontend solo muestre las opciones
válidas.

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
- Antes de escribir, se valida que todos los productos del pedido tengan fila
  de inventario. Si a alguno le falta, la cancelación responde `409` y no se
  restituye ninguna línea, aunque las demás sí tengan inventario.
- La restitución, el cambio de estado y la auditoría corren en la misma
  transacción: si una escritura falla, la transacción se revierte completa y no
  quedan devoluciones parciales ni cambios en el pedido o el historial.

## Errores

| Situación | Estado | Mensaje |
|---|---|---|
| Sin token | `401` | `Token inválido o expirado` |
| Rol distinto de administrador | `403` | `No tienes permisos para acceder a este recurso` |
| Estado vacío, ausente o que no es texto | `400` | Error de validación |
| Estado que no existe en `estado_pedido` | `400` | `El estado X no existe` |
| Pedido inexistente | `404` | `El pedido con ID X no existe` |
| Transición no permitida o estado terminal | `409` | `No se puede cambiar el pedido de X a Y` |
| Inventario no disponible para restituir | `409` | `No se pudo restituir el inventario del producto X` |

## Pruebas automatizadas

```text
npm test -- --runInBand
```

```text
PASS src/modules/productos/dto/actualizar-producto.dto.spec.ts
PASS src/modules/pedidos/dto/cambiar-estado-pedido.dto.spec.ts
PASS src/modules/inventario/services/inventario.service.spec.ts
PASS src/modules/pedidos/repositories/pedido.repository.cambiar-estado.spec.ts
PASS src/modules/pedidos/services/pedidos.service.spec.ts
PASS src/modules/pedidos/dto/crear-pedido.dto.spec.ts
PASS src/modules/productos/services/productos.service.spec.ts
PASS src/modules/productos/dto/actualizar-existencias.dto.spec.ts
PASS src/modules/productos/dto/actualizar-visibilidad.dto.spec.ts
PASS src/modules/productos/dto/producto-respuesta.dto.spec.ts

Test Suites: 10 passed, 10 total
Tests:       99 passed, 99 total
```

Pruebas nuevas de HU-12:

- DTO: acepta nombres de estado, normaliza espacios y mayúsculas; rechaza
  vacío, solo espacios, números, booleanos, más de 50 caracteres, petición sin
  estado y campos extra. Que el estado exista lo decide la base de datos.
- Servicio: devuelve el pedido actualizado con historial, `404` si no existe,
  `400` si el estado no existe, `409` por transición inválida y `409` si no se
  puede restituir el inventario.
- Detalle: `transicionesDisponibles` lista los destinos del estado actual en
  orden y queda vacía en un estado final.
- Productos: crear o editar con una categoría inexistente responde `400` sin
  escribir en la base (la validación pasa por `CategoriasService`).
- Inventario: `restituir` devuelve la cantidad al almacén, agrupa las líneas del
  mismo producto, rechaza la operación si el producto no tiene inventario y no
  escribe ninguna devolución si a un producto del lote le falta el inventario.
- Repositorio: al cancelar un pedido con dos productos, si falta el inventario
  del segundo no se actualiza el stock, ni el pedido, ni el historial; con
  inventario para ambos se restituye cada línea y se registra el cambio.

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

La tabla anterior corresponde a la versión con estados fijos en el código. En
esa versión el destino `pendiente` respondía `400`; ahora responde `409`.

### Verificación con estados en la base de datos

Base limpia `ecompacific_prueba_estados`: migraciones hasta HU-10 y seeders,
dos pedidos con estados en texto (`confirmado` y `cancelado`) y su historial
para simular datos existentes, y luego `npm run db:migrate`.

Migración:

- Crea los 4 estados y las 4 transiciones.
- Convierte los pedidos a `idEstadoPedido` 2 (`confirmado`) y 4 (`cancelado`) y
  el historial a llaves, sin perder registros.
- Deja las llaves foráneas `fk_pedido_estado_pedido`,
  `fk_historial_estado_anterior` y `fk_historial_estado_nuevo`.
- `db:migrate:undo` devuelve las columnas de texto con los mismos valores y
  borra las dos tablas; volver a migrar deja todo igual.

API (`NODE_ENV=production`, sin `synchronize`, puerto 3104):

| # | Caso | Esperado | Obtenido |
| ---: | --- | --- | --- |
| 1 | `GET /api/categorias` con `ADMIN` | `200` con Tecnología | `200` ✅ |
| 2 | `GET /api/categorias` con `VENDEDOR` | `403` | `403` ✅ |
| 3 | `GET /api/categorias` sin token | `401` | `401` ✅ |
| 4 | Crear producto con categoría 999 | `400` | `400 La categoría con ID 999 no existe` ✅ |
| 5 | Crear producto con categoría 1 | `201` | `201`, categoría Tecnología ✅ |
| 6 | Editar producto a categoría 999 | `400` | `400` ✅ |
| 7 | Pedidos existentes tras migrar | `confirmado` y `cancelado` | Iguales ✅ |
| 8 | Historial existente tras migrar | `null>pendiente`, `pendiente>confirmado` | Igual ✅ |
| 9 | Crear pedido | `201` en `pendiente` | `201 pendiente` ✅ |
| 10 | Stock tras crear (2 unidades) | 15 → 13 | 13 ✅ |
| 11 | Estado `enviado` | `400` | `400 El estado enviado no existe` ✅ |
| 12 | `pendiente → Entregado` | `409` | `409 No se puede cambiar el pedido de pendiente a entregado` ✅ |
| 13 | `pendiente → pendiente` | `409` | `409` ✅ |
| 14 | Cambio con `VENDEDOR` | `403` | `403` ✅ |
| 15 | `pendiente → " Confirmado "` | `200 confirmado` | `200 confirmado` ✅ |
| 16 | `confirmado → entregado` | `200 entregado` | `200 entregado` ✅ |
| 17 | Historial del pedido | 3 registros con nombres | `null>pendiente`, `pendiente>confirmado`, `confirmado>entregado` ✅ |
| 18 | `entregado → cancelado` | `409` | `409` ✅ |
| 19 | Cancelar desde `pendiente` (3 unidades) | `200` y stock restituido | `200`, stock 13 ✅ |
| 20 | Pedido migrado `cancelado → confirmado` | `409` | `409` ✅ |
| 21 | Pedido inexistente | `404` | `404` ✅ |

### Verificación de `transicionesDisponibles`

Base limpia `ecompacific_prueba_transiciones` con todas las migraciones y
seeders, `NODE_ENV=production`, puerto 3104.

| # | Caso | Esperado | Obtenido |
| ---: | --- | --- | --- |
| 1 | Detalle de un pedido `pendiente` | `["confirmado","cancelado"]` | Igual ✅ |
| 2 | Respuesta de `PATCH` a `confirmado` | `["entregado","cancelado"]` | Igual ✅ |
| 3 | Detalle del pedido `confirmado` | `["entregado","cancelado"]` | Igual ✅ |
| 4 | Respuesta de `PATCH` a `entregado` | `[]` | `[]` ✅ |
| 5 | Historial tras los cambios | 3 registros | 3 ✅ |
| 6 | Respuesta de `PATCH` a `cancelado` | `[]` | `[]` ✅ |
| 7 | Listado `GET /api/pedidos` | Sin el campo | Sin el campo ✅ |
| 8 | Respuesta pública de `POST /api/pedidos` | Sin el campo | Sin el campo ✅ |

## Módulo de categorías

`GET /api/categorias` (solo `ADMIN`) pasó de `ProductosModule` a un módulo
propio, `CategoriasModule` (`controllers`, `services`, `repositories`).
`ProductosService` valida la categoría con `CategoriasService.existe` y
`ProductoRepository` ya no consulta la tabla `categorias` por su cuenta. La ruta,
el rol y la respuesta no cambiaron.

## Pendiente

- HU-13 (catálogo con búsqueda y filtros) queda como tarea independiente.
- Reconciliar el esquema de pedidos con la tarea de base de datos #133 cuando
  esté disponible.

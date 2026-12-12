# HU-10 — Registro de pedidos contraentrega

## Alcance

Se implementó el registro público de pedidos:

```text
POST /api/pedidos
```

El backend recalcula precios y totales desde la base de datos, valida que los
productos estén activos y tengan existencias, y guarda el pedido, su detalle y
el historial inicial junto con el descuento de inventario dentro de una sola
transacción.

La respuesta no expone los datos de contacto del comprador.

## Decisión sobre el esquema

La tarea de base de datos **#133** (bonplus) todavía no estaba disponible. Para
no bloquear el backend, esta rama incluye el esquema mínimo que HU-10 necesita:

- Entidades Sequelize: `Pedido`, `DetallePedido`, `HistorialEstadoPedido`.
- Migración versionada: `backend/src/migrations/20261209000000-create-pedidos.js`.
- El esquema se crea solo con las migraciones. El script
  `database/HU-10-pedidos/esquema_pedidos.sql` que se agregó al principio se
  retiró: duplicaba la migración fuera de la carpeta del backend, y dos
  definiciones del mismo esquema se desincronizan en cuanto una de ellas
  cambia.
- En desarrollo, `synchronize` sigue creando las tablas al iniciar; en
  producción el esquema se aplica con `npm run db:migrate`.
- Cuando se integre #133, hay que comparar columnas y ajustar lo que difiera.

La migración crea las tres tablas con sus llaves foráneas:

- `detalle_pedido.idPedido` → `pedido.idPedido` (`ON DELETE CASCADE`).
- `detalle_pedido.idProducto` → `producto.idProducto` (`ON UPDATE RESTRICT`,
  `ON DELETE RESTRICT`; ver la corrección más abajo).
- `historial_estado_pedido.idPedido` → `pedido.idPedido` (`ON DELETE CASCADE`).
- `historial_estado_pedido.idUsuario` → `usuarios.id` (`ON DELETE SET NULL`).

Es idempotente: si una tabla ya existe (por ejemplo, porque `synchronize` la creó
en desarrollo), la omite. Se validó en una base limpia con
`npx sequelize-cli db:migrate`, y su `down()` revierte las tres tablas.

### Corrección: la línea del pedido no sigue los cambios del producto

La migración original creó `detalle_pedido.idProducto → producto.idProducto`
con `ON UPDATE CASCADE`. Eso contradice la regla de protección del historial:
una línea de pedido guarda su propia copia de `nombreProducto` y
`precioUnitario`, y la referencia al producto no debe cambiar en cascada.

La migración `20261211000000-detalle-pedido-producto-restrict.js` reemplaza esa
llave por `fk_detalle_pedido_producto` con `ON UPDATE RESTRICT` y
`ON DELETE RESTRICT`. Busca la llave anterior por columna, porque su nombre lo
genera MySQL (`detalle_pedido_ibfk_2`) y puede variar entre bases. Su `down()`
vuelve a `ON UPDATE CASCADE`.

Verificación en una base limpia:

| # | Caso | Esperado | Obtenido |
| ---: | --- | --- | --- |
| 1 | Llave tras migrar | `RESTRICT` / `RESTRICT` | `RESTRICT` / `RESTRICT` ✅ |
| 2 | Llave tras `db:migrate:undo` | `CASCADE` al actualizar | `CASCADE` ✅ |
| 3 | Llave tras migrar otra vez | `RESTRICT` / `RESTRICT` | `RESTRICT` / `RESTRICT` ✅ |
| 4 | Cambiar el id de un producto con pedidos | Rechazado | Rechazado por `fk_detalle_pedido_producto` ✅ |
| 5 | Borrar un producto con pedidos | Rechazado | Rechazado ✅ |
| 6 | Editar nombre y precio de ese producto | Permitido | Permitido ✅ |

La API no cambia: los productos nunca cambian de id y no se borran (se
desactivan con `activo = false`).

## Reutilización de módulos

El registro de pedidos no accede directamente a las entidades de productos ni de
inventario:

- `ProductosModule` expone `ProductoRepository.buscarPorIdsConBloqueo`, que
  devuelve los productos con `SELECT ... FOR UPDATE` dentro de la transacción.
- `InventarioModule` expone `InventarioService.reservar`, que concentra la
  validación de existencias y el descuento por almacén.
- `PedidosModule` importa ambos módulos y solo conserva las entidades y la
  persistencia propias del pedido.

Así, la lógica de stock deja de estar duplicada en `PedidoRepository` y queda
disponible para futuras HUs de carrito, pagos o devoluciones.

Tablas creadas:

| Tabla | Propósito |
|---|---|
| `pedido` | Cabecera: código de solicitud, comprador, total, estado y fechas |
| `detalle_pedido` | Líneas con nombre y precio histórico del producto |
| `historial_estado_pedido` | Auditoría de cambios de estado (base para HU-12) |

El detalle guarda `nombreProducto` y `precioUnitario` como copia histórica, de
modo que un cambio posterior de precio o nombre no altera pedidos anteriores.

## Contrato de la petición

`POST /api/pedidos` — público, sin autenticación.

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `nombreComprador` | texto | Sí | 1 a 150 caracteres |
| `telefonoComprador` | texto | Sí | 7 a 30 caracteres, dígitos y `+ - ( ) .` |
| `items` | lista | Sí | 1 a 50 productos, sin repetir `idProducto` |
| `items[].idProducto` | entero | Sí | Mayor o igual que 1 |
| `items[].cantidad` | entero | Sí | Mayor o igual que 1 |
| `codigoSolicitud` | UUID | No | Si no se envía, el servidor genera uno |

El `ValidationPipe` global usa `whitelist` y `forbidNonWhitelisted`, así que
campos como `total`, `precio` o `direccionEntrega` se rechazan con `400`. El
cliente no puede imponer importes.

Ejemplo:

```json
{
  "nombreComprador": "Ana Pérez",
  "telefonoComprador": "3001234567",
  "items": [{ "idProducto": 1, "cantidad": 2 }],
  "codigoSolicitud": "3f1c2b4a-5d6e-4f70-8a91-2b3c4d5e6f70"
}
```

## Contrato de la respuesta

`201 Created`

```json
{
  "success": true,
  "data": {
    "id": 3,
    "codigoSolicitud": "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
    "estado": "pendiente",
    "total": 240000,
    "fechaPedido": "2026-12-09T19:12:41Z",
    "detalles": [
      {
        "idProducto": 1,
        "nombreProducto": "Teclado Mecánico RGB",
        "precioUnitario": 240000,
        "cantidad": 1,
        "subtotal": 240000
      }
    ]
  },
  "timestamp": "2026-12-09T19:12:41.387Z",
  "path": "/api/pedidos"
}
```

No incluye `nombreComprador` ni `telefonoComprador`.

## Reglas de negocio

- El precio unitario y el total se calculan en el servidor con los valores
  vigentes de la base de datos.
- Se valida que cada producto exista, esté activo y tenga existencias
  suficientes sumando todos sus almacenes.
- El inventario se descuenta por almacén en orden ascendente de `idInventario`.
- Todo ocurre en una transacción: si una línea falla, no se guarda el pedido ni
  se descuenta ninguna unidad.
- El pedido nace en estado `pendiente` y se registra en el historial con
  `estadoAnterior = null`.
- **Idempotencia:** `codigoSolicitud` es único. Un reintento con el mismo código
  devuelve el pedido existente sin crear otro ni descontar stock otra vez. Si
  dos solicitudes iguales llegan a la vez, la que pierde devuelve el pedido ya
  creado. La comprobación se repite fuera de la transacción, porque la que
  pierde puede fallar antes por stock: al no quedar unidades, su reserva
  devuelve `stock-insuficiente` y solo después llega a la consulta del código.
- **Concurrencia:** los productos e inventarios se leen con
  `SELECT ... FOR UPDATE`, así que dos compradores que disputan la última
  unidad no generan sobreventa; el segundo recibe `409`. Ese `409` se mantiene
  cuando el código es distinto; si el código es el mismo, se responde con el
  pedido existente y no se descuenta de nuevo.
- No se exponen datos de contacto en la respuesta.

## Errores

| Situación | Estado | Mensaje |
|---|---|---|
| Datos inválidos o campo extra | `400` | Errores de validación |
| Producto repetido en dos líneas | `400` | El pedido no puede repetir el mismo producto |
| Producto inexistente | `400` | El producto con ID X no existe |
| Producto inactivo | `409` | El producto con ID X no está disponible |
| Stock insuficiente | `409` | El producto con ID X solo tiene N unidades disponibles |

## Pruebas automatizadas

```text
npm test -- --runInBand
```

```text
PASS src/modules/inventario/services/inventario.service.spec.ts
PASS src/modules/pedidos/dto/crear-pedido.dto.spec.ts
PASS src/modules/pedidos/repositories/pedido.repository.spec.ts
PASS src/modules/pedidos/services/pedidos.service.spec.ts
PASS src/modules/productos/dto/producto-respuesta.dto.spec.ts
PASS src/modules/productos/dto/actualizar-existencias.dto.spec.ts
PASS src/modules/productos/dto/actualizar-visibilidad.dto.spec.ts
PASS src/modules/productos/services/productos.service.spec.ts

Test Suites: 8 passed, 8 total
Tests:       56 passed, 56 total
```

Para HU-10 se cubren 31 pruebas:

- DTO: pedido válido, cadenas numéricas, sin productos, cantidad cero,
  negativa, decimal, vacía, con espacios o booleana, producto inválido, nombre y
  teléfono obligatorios, teléfono con formato inválido, UUID válido o inválido y
  rechazo de campos extra.
- Servicio de pedidos: creación correcta, respuesta sin contacto, generación y
  reutilización del código de solicitud, reintento idempotente, producto
  repetido, producto inexistente, producto inactivo y stock insuficiente.
- Repositorio de pedidos: dos solicitudes simultáneas con el mismo código
  reciben la misma respuesta (la primera `creado` y la segunda `existente`),
  generan un solo pedido y descuentan una sola unidad; una solicitud concurrente
  que falla por stock devuelve el pedido existente sin insertar ni descontar, y
  el `409` se mantiene cuando no hay una solicitud concurrente con el mismo
  código.
- Servicio de inventario: descuento en un almacén, reparto entre almacenes,
  rechazo sin descontar cuando falta stock, suma de líneas del mismo producto y
  producto sin inventario.

## Pruebas manuales contra la API

Servidor con `npm run build` y `PORT=3002 node dist/src/main`. Base `ecompacific`
con el producto 1 (precio 240000, stock 15), producto 2 (activo, stock 10) y
producto 3 (stock 0).

| # | Caso | Resultado esperado | Resultado obtenido |
| ---: | --- | --- | --- |
| 1 | Crear pedido válido (2 unidades) | `201`, total 480000 y stock 13 | `201`, total 480000, stock 13 ✅ |
| 2 | Respuesta del pedido | Sin nombre ni teléfono | Solo `id`, `codigoSolicitud`, `estado`, `total`, `fechaPedido`, `detalles` ✅ |
| 3 | Reintento con el mismo código | Mismo pedido y stock sin cambios | Mismo `id`, stock 13 ✅ |
| 4 | Una línea válida y otra sin stock | `409` y stock intacto | `409`, stock 13, sin descuento parcial ✅ |
| 5 | Stock insuficiente | `409` | `409`, mensaje con unidades disponibles ✅ |
| 6 | Producto inactivo | `409` | `409`, producto no disponible ✅ |
| 7 | Producto inexistente | `400` | `400`, producto no existe ✅ |
| 8 | Dos solicitudes por la última unidad | Un `201` y un `409`, stock 0 | `201/409`, stock 0, sin sobreventa ✅ |
| 9 | Limpieza | Sin pedidos de prueba y stock restaurado | 0 pedidos, producto 1 en 15 y producto 3 en 0 ✅ |

## Seguridad y datos

- El endpoint es público únicamente para crear el pedido.
- La respuesta no devuelve contacto ni datos personales.
- No existe todavía un endpoint público para consultar pedidos.
- Las pruebas usaron datos ficticios.

## Pendiente

- **HU-11:** lista y detalle administrativo de pedidos.
- **HU-12:** transiciones de estado, auditoría con administrador y restitución
  única de stock al cancelar.
- Reconciliar el esquema con #133 cuando esté disponible.

# HU-05 — Consulta administrativa y edición de productos

## Endpoints implementados

```text
GET   /api/productos/:id/detalle
PATCH /api/productos/:id
```

- **Acceso:** solo usuarios con rol `ADMIN`.
- **Autenticación:** `Authorization: Bearer <accessToken>`.
- **Respuesta correcta:** `200 OK` con el producto en formato administrativo.

## Archivos principales

- `backend/src/modules/productos/controllers/productos.controller.ts`
- `backend/src/modules/productos/services/productos.service.ts`
- `backend/src/modules/productos/repositories/producto.repository.ts`
- `backend/src/modules/productos/dto/actualizar-producto.dto.ts`
- `backend/src/modules/productos/dto/producto-administrativo.dto.ts`

## Detalle administrativo

`GET /api/productos/:id/detalle` devuelve el producto aunque esté **inactivo**, junto con los datos de inventario que necesita el formulario de edición:

```json
{
  "success": true,
  "data": {
    "id": 1,
    "nombre": "Teclado Mecánico RGB",
    "imagenUrl": "https://images.unsplash.com/photo-1587829741301-dc798b83add3",
    "precio": 240000,
    "disponible": true,
    "descripcion": "Teclado switches red con iluminación RGB personalizable y cable extraíble",
    "idCategoria": 1,
    "categoria": "Tecnología",
    "activo": true,
    "marca": "EcomPacific",
    "cantidadDisponible": 15,
    "stockMinimo": 5,
    "idAlmacen": 1,
    "ubicacionAlmacen": "Almacén principal"
  },
  "timestamp": "2026-12-01T19:45:18.676Z",
  "path": "/api/productos/1/detalle"
}
```

El endpoint público `GET /api/productos/:id` sigue ocultando los productos inactivos (`404`), de modo que el catálogo de clientes no cambia.

## Edición parcial

`PATCH /api/productos/:id` acepta cualquiera de los campos de creación, todos opcionales:

| Campo | Tipo | Regla |
|---|---|---|
| `nombre` | texto | 1 a 150 caracteres |
| `descripcion` | texto | Texto libre |
| `precio` | número | Mayor que 0, máximo 2 decimales |
| `imagenUrl` | texto | URL `http`/`https` válida |
| `marca` | texto | Máximo 100 caracteres |
| `idCategoria` | entero | Debe existir en `categorias` |
| `activo` | booleano | Activa o desactiva el producto |
| `cantidadDisponible` | entero | Mayor o igual a 0. Requiere la cantidad original en `cantidadDisponibleEsperada` |
| `cantidadDisponibleEsperada` | entero | Cantidad que se mostró al cargar el detalle; el servidor devuelve `409` si difiere del stock actual |
| `stockMinimo` | entero | Mayor o igual a 0 |
| `idAlmacen` | entero | Mayor o igual a 1 |
| `ubicacionAlmacen` | texto | Máximo 100 caracteres |

Comportamiento:

- Solo se actualizan los campos enviados; el resto conserva su valor.
- El producto y su inventario se actualizan dentro de **una sola transacción**.
- Si el producto no existe se responde `404`.
- Si un dato es inválido, no se modifica nada.
- Un cuerpo vacío `{}` es válido y devuelve el producto sin cambios.
- `null` solo se acepta en los campos que pueden quedar vacíos: `descripcion`,
  `marca` y `ubicacionAlmacen`. En `nombre`, `precio`, `imagenUrl`,
  `idCategoria`, `activo`, `cantidadDisponible`, `stockMinimo` e `idAlmacen`
  responde `400`. Antes de esta corrección, por ejemplo `{"precio": null}` pasaba
  la validación y llegaba a la base de datos, que lo rechazaba con un error
  `500`. Un campo omitido sigue significando "no cambiar".
- Por la misma regla, al crear un producto `activo`, `stockMinimo` e
  `idAlmacen` se pueden omitir para usar su valor por defecto, pero enviarlos en
  `null` responde `400`.

El contrato actualizado del ajuste concurrente y sus pruebas se documentan en [HU-07](HU-07-ajuste-existencias.md).

## Resultados de las pruebas originales

Servidor con `npm run build` y `PORT=3002 node dist/src/main`. Base de datos `ecompacific`.

| # | Caso | Resultado esperado | Resultado obtenido |
|---:|---|---|---|
| 1 | `GET /:id/detalle` sin token | `401` | `401` ✅ |
| 2 | `GET /:id/detalle` con `VENDEDOR` | `403` | `403` ✅ |
| 3 | `GET /1/detalle` con `ADMIN` (activo) | `200` con inventario | `200` ✅ |
| 4 | `GET /2/detalle` con `ADMIN` (inactivo) | `200` con `activo: false` | `200` ✅ |
| 5 | `GET /2` público (inactivo) | `404` | `404` ✅ |
| 6 | `GET /999/detalle` | `404` | `404` ✅ |
| 7 | `PATCH /1` sin token | `401` | `401` ✅ |
| 8 | `PATCH /1` con `VENDEDOR` | `403` | `403` ✅ |
| 9 | `PATCH` con `precio: 0` | `400` | `400` ✅ |
| 10 | `PATCH` con `idCategoria: 999` | `400` | `400` ✅ |
| 11 | `PATCH` con `cantidadDisponible: -5` | `400` | `400` ✅ |
| 12 | `PATCH` con `imagenUrl` inválida | `400` | `400` ✅ |
| 13 | `PATCH /999` | `404` | `404` ✅ |
| 14 | `PATCH` parcial (`precio` y stock) | `200` con nuevos valores | `200` ✅ |
| 15 | `PATCH` con `activo: false` | `200` con `activo: false` | `200` ✅ |
| 16 | `GET /1` público tras desactivar | `404` | `404` ✅ |
| 17 | `PATCH` con `activo: true` | `200` con `activo: true` | `200` ✅ |
| 18 | Restaurar valores originales | `200` | `200` ✅ |

### Sin cambios ante datos inválidos

Se leyó el producto antes y después de los intentos inválidos:

```text
Sin cambios tras invalidos: precio 240000 -> 240000 | stock 15 -> 15
```

### Actualización parcial

```text
PATCH { "precio": 255000, "cantidadDisponible": 20 }  -> 200
id=1 precio=255000 activo=True stock=20 stockMin=5 cat=Tecnología
```

Solo cambiaron los dos campos enviados; `nombre`, `stockMinimo`, `marca` y categoría se conservaron.

### Errores representativos

`PATCH` con `precio: 0`:

```json
{
  "message": ["El precio debe ser mayor que 0"],
  "error": "Bad Request",
  "statusCode": 400
}
```

`PATCH` con `idCategoria: 999`:

```json
{
  "message": "La categoría con ID 999 no existe",
  "error": "Bad Request",
  "statusCode": 400
}
```

`GET /api/productos/999/detalle`:

```json
{
  "message": "Producto con ID 999 no encontrado",
  "error": "Not Found",
  "statusCode": 404
}
```

## Pedidos históricos (criterio verificado en sprint 4)

Criterio: *"Editar un producto no altera precios o nombres históricos de
pedidos ya registrados"*. Cuando se implementó esta HU no existían pedidos;
se verificó con el registro de pedidos de HU-10, sobre una base limpia con
todas las migraciones y seeders, servidor con `NODE_ENV=production`.

Cada línea de pedido (`detalle_pedido`) guarda una copia de `nombreProducto` y
`precioUnitario` al momento de la compra; el pedido se lee desde esas copias y
no desde la tabla `producto`.

| # | Caso | Esperado | Obtenido |
| ---: | --- | --- | --- |
| 1 | Pedido de 2 unidades del producto 1 | `201`, Teclado Mecánico RGB a 240000 | Igual ✅ |
| 2 | `PATCH /api/productos/1` con nombre y precio nuevos | `200`, Teclado Editado HU05 a 275000 | Igual ✅ |
| 3 | Consultar el pedido del caso 1 | Conserva Teclado Mecánico RGB, 240000 y total 480000 | Igual ✅ |
| 4 | Pedido nuevo del producto 1 | Usa Teclado Editado HU05 a 275000 | Igual ✅ |
| 5 | Restaurar el producto y consultar el pedido del caso 1 | Sin cambios | Sin cambios ✅ |

## Conclusión

La consulta administrativa y la edición cumplen lo pedido:

- El administrador puede precargar el formulario con productos activos e inactivos.
- La edición es parcial y valida las mismas reglas que la creación.
- Un producto inexistente responde `404`.
- Editar un producto no cambia el nombre ni el precio de los pedidos ya registrados.
- Los datos inválidos o las peticiones sin permisos no modifican el producto.
- Los valores usados en las pruebas se restauraron y la base de datos quedó igual que antes.

# HU-06 — Cambio de visibilidad de productos

## Endpoint implementado

```text
PATCH /api/productos/:id/visibilidad
```

- **Acceso:** solo usuarios con rol `ADMIN`.
- **Autenticación:** `Authorization: Bearer <accessToken>`.
- **Respuesta correcta:** `200 OK` con el detalle administrativo del producto.
- **Efecto:** cambia únicamente `activo`; no borra el producto ni sus referencias.

## Archivos principales

- `backend/src/modules/productos/controllers/productos.controller.ts`
- `backend/src/modules/productos/services/productos.service.ts`
- `backend/src/modules/productos/repositories/producto.repository.ts`
- `backend/src/modules/productos/dto/actualizar-visibilidad.dto.ts`

## Contrato de la petición

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `activo` | booleano | Sí | `true` publica el producto; `false` lo oculta |

Ejemplo para desactivar:

```json
{
  "activo": false
}
```

El `ValidationPipe` global usa `forbidNonWhitelisted`, así que cualquier campo
distinto de `activo` (por ejemplo `precio`) se rechaza con `400`. De esta forma
el endpoint no puede modificar datos comerciales por accidente.

## Comportamiento

- La actualización se ejecuta dentro de una transacción con bloqueo de fila
  (`SELECT ... FOR UPDATE`). Un error durante la escritura revierte el cambio.
- Si el producto no existe, responde `404` y no altera nada.
- Al desactivar:
  - `GET /api/productos` deja de incluirlo.
  - `GET /api/productos/:id` responde `404`.
  - `GET /api/productos/:id/detalle` (administrativo) sigue devolviéndolo con
    `activo: false` para poder reactivarlo.
- Al reactivar vuelve a aparecer en catálogo y detalle público.
- El producto y sus registros de inventario se conservan; solo cambia el estado.
- Un producto inactivo no se admite en pedidos nuevos: `POST /api/pedidos`
  responde `409` (ver la verificación con pedidos más abajo).

## Pruebas automatizadas

```text
npm test -- --runInBand
```

```text
PASS src/modules/productos/services/productos.service.spec.ts
PASS src/modules/productos/dto/actualizar-visibilidad.dto.spec.ts

Test Suites: 2 passed, 2 total
Tests:       6 passed, 6 total
```

Se cubren:

- Desactivación y reactivación con respuesta del detalle administrativo.
- `404` cuando el producto no existe.
- Validación del DTO: acepta booleanos y rechaza valores no booleanos o ausentes.
- Conservación de nombre, precio y existencias al cambiar la visibilidad.

## Pruebas manuales contra la API

Servidor con `npm run build` y `PORT=3002 node dist/src/main`. Base de datos
`ecompacific`, producto `1` (Teclado Mecánico RGB, precio 240000, stock 15).

| # | Caso | Resultado esperado | Resultado obtenido |
|---:|---|---|---|
| 1 | `PATCH /api/productos/1/visibilidad` sin token | `401` | `401` ✅ |
| 2 | `PATCH` con token de `VENDEDOR` | `403` | `403` ✅ |
| 3 | `activo: "inactivo"` | `400` | `400` ✅ |
| 4 | Campo extra `precio` | `400` | `400` ✅ |
| 5 | Producto `999999` | `404` | `404` ✅ |
| 6 | Desactivar producto `1` | `200` con `activo: false` | `200` ✅ |
| 7 | Catálogo público tras desactivar | Producto `1` ausente | `0` apariciones ✅ |
| 8 | Detalle público tras desactivar | `404` | `404` ✅ |
| 9 | Detalle administrativo tras desactivar | `200` con `activo: false` | `200` ✅ |
| 10 | Reactivar producto `1` | `200` con `activo: true` | `200` ✅ |
| 11 | Catálogo público tras reactivar | Producto `1` presente | `1` aparición ✅ |
| 12 | Detalle público tras reactivar | `200` | `200` ✅ |
| 13 | Datos comerciales intactos | Nombre, precio y stock iguales | Sin cambios ✅ |

### 1. Sin token

```json
{
  "message": "Token inválido o expirado",
  "error": "Unauthorized",
  "statusCode": 401
}
```

### 2. Con rol `VENDEDOR`

```json
{
  "message": "No tienes permisos para acceder a este recurso",
  "error": "Forbidden",
  "statusCode": 403
}
```

### 3. Cuerpo inválido

`activo: "inactivo"`:

```json
{
  "message": ["El campo activo debe ser verdadero o falso"],
  "error": "Bad Request",
  "statusCode": 400
}
```

Campo extra `precio`:

```json
{
  "message": ["property precio should not exist"],
  "error": "Bad Request",
  "statusCode": 400
}
```

### 4. Producto inexistente

```json
{
  "message": "Producto con ID 999999 no encontrado",
  "error": "Not Found",
  "statusCode": 404
}
```

### 5. Desactivación correcta

**Resultado:** `200 OK`

```json
{
  "success": true,
  "data": {
    "id": 1,
    "nombre": "Teclado Mecánico RGB",
    "imagenUrl": "https://images.unsplash.com/photo-1587829741301-dc798b83add3",
    "precio": 240000,
    "disponible": false,
    "descripcion": "Teclado switches red con iluminación RGB personalizable y cable extraíble",
    "idCategoria": 1,
    "categoria": "Tecnología",
    "activo": false,
    "marca": "EcomPacific",
    "cantidadDisponible": 15,
    "stockMinimo": 5,
    "idAlmacen": 1,
    "ubicacionAlmacen": "Almacén principal"
  },
  "timestamp": "2026-12-04T21:18:28.129Z",
  "path": "/api/productos/1/visibilidad"
}
```

### 6. Reactivación correcta

**Resultado:** `200 OK`, con `"activo": true` y `"disponible": true`.

## Verificación con pedidos (criterio pendiente, cerrado en sprint 4)

Cuando se implementó esta HU no existía el registro de pedidos, así que el
criterio "no se admite en pedidos nuevos" quedó pendiente. Se verificó con el
registro de pedidos de HU-10, sobre una base limpia con todas las migraciones y
seeders, servidor con `NODE_ENV=production`.

| # | Caso | Esperado | Obtenido |
| ---: | --- | --- | --- |
| 1 | Pedido con el producto 4 mientras está activo | `201` | `201` ✅ |
| 2 | Desactivar el producto 4 | `200`, `activo: false` | `200` ✅ |
| 3 | Pedido nuevo con el producto 4 | `409` | `409 El producto con ID 4 no está disponible` ✅ |
| 4 | Stock del producto 4 tras el rechazo | Sin cambios (9) | 9 ✅ |
| 5 | Pedido mixto: producto 1 (activo) + producto 4 (inactivo) | `409` | `409 El producto con ID 4 no está disponible` ✅ |
| 6 | Stock del producto 1 tras el rechazo | Sin descuento parcial (12) | 12 ✅ |
| 7 | Consultar el pedido del caso 1 | `200` con su línea | `200`, línea `Laptop Gaming` ✅ |
| 8 | Reactivar y pedir de nuevo | `201` | `201` ✅ |

Desactivar no borra el producto ni afecta los pedidos que ya lo incluían.

## Conclusión

La HU-06 cumple lo pedido:

- Solo un administrador autenticado puede cambiar la visibilidad.
- El cambio afecta únicamente el estado de publicación.
- El producto no se borra y conserva sus datos y su inventario.
- Al desactivar desaparece del catálogo y del detalle público; al reactivar vuelve.
- Un producto inactivo no se admite en pedidos nuevos, ni solo ni junto a
  productos activos, y el rechazo no descuenta stock.
- Un producto inexistente responde `404` sin efectos secundarios.

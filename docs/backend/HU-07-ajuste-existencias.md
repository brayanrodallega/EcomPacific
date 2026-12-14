# HU-07 — Ajuste de existencias

## Endpoint implementado

```text
PATCH /api/productos/:id/existencias
```

- **Acceso:** solo usuarios con rol `ADMIN`.
- **Autenticación:** `Authorization: Bearer <accessToken>`.
- **Respuesta correcta:** `200 OK` con el detalle administrativo del producto.
- **Efecto:** cambia únicamente `cantidadDisponible`; no toca nombre, precio,
  descripción, categoría, marca, visibilidad ni stock mínimo.

## Archivos principales

- `backend/src/modules/productos/controllers/productos.controller.ts`
- `backend/src/modules/productos/services/productos.service.ts`
- `backend/src/modules/productos/repositories/producto.repository.ts`
- `backend/src/modules/productos/dto/actualizar-existencias.dto.ts`

## Contrato de la petición

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `cantidadDisponible` | entero | Sí | Nueva cantidad, entre 0 y 2147483647 |
| `cantidadDisponibleEsperada` | entero | Sí | Cantidad que mostró `GET /api/productos/:id/detalle` |

Ejemplo:

```json
{
  "cantidadDisponible": 15,
  "cantidadDisponibleEsperada": 10
}
```

Se aceptan cadenas numéricas (`"12"`), que se convierten antes de validar. Los
valores que no representan un número se rechazan con `400` **antes** de
convertirlos: cadena vacía (`""`), cadena con solo espacios (`"   "`), `false` y
`true`. Solo el `0` explícito (número `0` o cadena `"0"`) se interpreta como
cero; nunca se acepta un valor vacío o booleano como si fuera `0` o `1`. El
`ValidationPipe` global usa `forbidNonWhitelisted`, así que un campo extra como
`precio` se rechaza con `400`. De esta forma el endpoint no puede modificar los
datos comerciales.

## Comportamiento

- La escritura se hace dentro de una transacción con bloqueo de fila
  (`SELECT ... FOR UPDATE`) sobre el producto y su inventario. Si algo falla,
  la transacción revierte y el inventario queda como estaba.
- Si el producto no existe, responde `404` y no altera nada.
- Si el producto existe pero no tiene registro de inventario, responde `409`
  (`Conflict`) en lugar de inventar un registro.
- El campo público `disponible` se recalcula a partir del nuevo stock:
  - `0` unidades → `disponible: false` (agotado), pero el producto sigue en el
    catálogo si está activo.
  - Más de `0` unidades → `disponible: true`.
- La concurrencia con pedidos se verificó en el sprint 4, cuando se integró el
  registro de pedidos (ver "Concurrencia con pedidos" más abajo).

## Pruebas automatizadas

```text
npm test -- --runInBand
```

```text
PASS src/modules/productos/services/productos.service.spec.ts
PASS src/modules/productos/dto/actualizar-existencias.dto.spec.ts
PASS src/modules/productos/dto/actualizar-visibilidad.dto.spec.ts

Test Suites: 3 passed, 3 total
Tests:       21 passed, 21 total
```

Para HU-07 se cubren:

- Actualización correcta y respuesta con el nuevo stock.
- `404` cuando el producto no existe.
- `409` cuando el producto no tiene inventario asociado.
- DTO: acepta `0`, enteros positivos, cadenas numéricas (`"12"`) y la cadena
  `"0"`.
- DTO: rechaza negativos, decimales, valores no numéricos y campo ausente.
- DTO: rechaza `""`, `"   "`, `false` y `true` sin convertirlos a `0` o `1`, y
  verifica que el valor original no se transforme.

## Pruebas manuales originales contra la API

Estos resultados son anteriores al guardado condicional. Para repetirlos con el contrato actual, envía también `cantidadDisponibleEsperada` para toda operación de stock.

Servidor con `npm run build` y `PORT=3002 node dist/src/main`. Base de datos
`ecompacific`, producto `1` (Teclado Mecánico RGB, precio 240000, stock inicial 15).

| # | Caso | Resultado esperado | Resultado obtenido |
|---:|---|---|---|
| 1 | `PATCH /api/productos/1/existencias` sin token | `401` | `401` ✅ |
| 2 | `PATCH` con token de `VENDEDOR` | `403` | `403` ✅ |
| 3 | Sin cuerpo | `400` | `400` ✅ |
| 4 | `cantidadDisponible: -1` | `400` | `400` ✅ |
| 5 | `cantidadDisponible: 1.5` | `400` | `400` ✅ |
| 6 | `cantidadDisponible: "muchas"` | `400` | `400` ✅ |
| 7 | Campo extra `precio` | `400` | `400` ✅ |
| 8 | Producto `999999` | `404` | `404` ✅ |
| 9 | `cantidadDisponible: "12"` | `200` con stock 12 | `200`, stock 12 ✅ |
| 10 | `cantidadDisponible: 0` | `200` con stock 0 y `disponible: false` | `200` ✅ |
| 11 | Catálogo con stock 0 | Producto presente con `disponible: false` | Presente, `false` ✅ |
| 12 | Detalle público con stock 0 | `200` con `disponible: false` | `200`, `false` ✅ |
| 13 | Reponer a 15 | `200` con stock 15 y `disponible: true` | `200` ✅ |
| 14 | Detalle público repuesto | `200` con `disponible: true` | `200`, `true` ✅ |
| 15 | Datos comerciales intactos | Nombre, precio y visibilidad iguales | Sin cambios ✅ |
| 16 | `cantidadDisponible: ""` | `400` sin cambiar el stock | `400`, stock 15 ✅ |
| 17 | `cantidadDisponible: "   "` | `400` sin cambiar el stock | `400`, stock 15 ✅ |
| 18 | `cantidadDisponible: false` | `400` sin cambiar el stock | `400`, stock 15 ✅ |
| 19 | `cantidadDisponible: true` | `400` sin cambiar el stock | `400`, stock 15 ✅ |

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

`cantidadDisponible: -1`:

```json
{
  "message": ["Las existencias no pueden ser negativas"],
  "error": "Bad Request",
  "statusCode": 400
}
```

`cantidadDisponible: 1.5`:

```json
{
  "message": ["Las existencias deben ser un número entero"],
  "error": "Bad Request",
  "statusCode": 400
}
```

`cantidadDisponible: ""`, `"   "`, `false` o `true` (valores que antes se
convertían a `0` o `1`):

```json
{
  "message": [
    "Las existencias no pueden ser negativas",
    "Las existencias deben ser un número entero"
  ],
  "error": "Bad Request",
  "statusCode": 400
}
```

El valor original no se transforma, así que el inventario queda intacto.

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

### 5. Ajuste correcto a cero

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
    "activo": true,
    "marca": "EcomPacific",
    "cantidadDisponible": 0,
    "stockMinimo": 5,
    "idAlmacen": 1,
    "ubicacionAlmacen": "Almacén principal"
  },
  "timestamp": "2026-12-04T21:24:00.000Z",
  "path": "/api/productos/1/existencias"
}
```

### 6. Producto sin inventario

Cubierto por prueba unitaria: el servicio responde `409 Conflict` con el mensaje
`El producto con ID <id> no tiene un registro de inventario asociado`.

## Concurrencia con pedidos

Tanto el ajuste dedicado como la edición general comparan la cantidad informada con la fila de inventario que está bloqueada por la transacción. Si un pedido ya descontó unidades, el ajuste con una lectura antigua devuelve `409`. En la edición general se revierten también los demás campos de la misma petición. La interfaz indica que se debe recargar y revisar el ajuste; no reintenta automáticamente.

Si el ajuste válido se aplica primero, el pedido se calcula sobre la nueva cantidad. Si el pedido se aplica primero, el ajuste anterior se rechaza: no se recuperan las unidades vendidas por sobrescritura. Los ajustes sin cambios de cantidad conservan el contrato habitual de edición.

### Reproducción en QA

1. En una base desechable, configura un producto activo con 2 unidades y abre su detalle administrativo.
2. Crea por separado un pedido válido de 1 unidad.
3. Envía `{"cantidadDisponible":4,"cantidadDisponibleEsperada":2}` por cada ruta de ajuste en rondas separadas: debe responder `409` y quedar 1 unidad.
4. Vuelve a leer el detalle, revisa la cantidad y ajusta informando `cantidadDisponibleEsperada: 1`: debe responder `200` y quedar 4 unidades.
5. Repite enviando compra y ajuste a la vez desde la base de 2 unidades. Los resultados consistentes son ajuste aceptado y 3 unidades finales, o ajuste rechazado y 1 unidad final.

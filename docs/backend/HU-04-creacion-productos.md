# HU-04 — Creación de productos

## Endpoint implementado

```text
POST /api/productos
```

- **Acceso:** solo usuarios con rol `ADMIN`.
- **Autenticación:** `Authorization: Bearer <accessToken>`.
- **Respuesta correcta:** `201 Created` con el producto creado.

## Archivos principales

- `backend/src/modules/productos/controllers/productos.controller.ts`
- `backend/src/modules/productos/services/productos.service.ts`
- `backend/src/modules/productos/repositories/producto.repository.ts`
- `backend/src/modules/productos/dto/crear-producto.dto.ts`

## Contrato de la petición

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `nombre` | texto | Sí | 1 a 150 caracteres, sin espacios vacíos |
| `descripcion` | texto | No | Texto libre |
| `precio` | número | Sí | Mayor que 0, máximo 2 decimales |
| `imagenUrl` | texto | Sí | URL `http`/`https` válida, máximo 500 caracteres |
| `marca` | texto | No | Máximo 100 caracteres |
| `idCategoria` | entero | Sí | Debe existir en `categorias` |
| `activo` | booleano | No | Por defecto `true` |
| `cantidadDisponible` | entero | Sí | Mayor o igual a 0 |
| `stockMinimo` | entero | No | Mayor o igual a 0, por defecto `0` |
| `idAlmacen` | entero | No | Mayor o igual a 1, por defecto `1` |
| `ubicacionAlmacen` | texto | No | Máximo 100 caracteres |

Ejemplo:

```json
{
  "nombre": "Mouse Inalámbrico de Prueba",
  "descripcion": "Producto creado por la prueba automatizada de HU-04",
  "precio": 85000,
  "imagenUrl": "https://images.unsplash.com/photo-1527814050087-3793815479db",
  "marca": "EcomPacific",
  "idCategoria": 1,
  "cantidadDisponible": 12,
  "stockMinimo": 3
}
```

## Comportamiento

- El producto y su registro de inventario se crean dentro de **una sola transacción**. Si falla cualquiera de los dos inserts, no queda nada guardado.
- La categoría se valida contra la tabla `categorias` antes de crear el producto.
- Los campos numéricos aceptan valores numéricos o cadenas numéricas (`"85000"`), que se convierten antes de validar.
- Los campos desconocidos se rechazan gracias a `forbidNonWhitelisted` del `ValidationPipe` global.
- Sin token se responde `401`; con un rol distinto de `ADMIN`, `403`.

## Resultados de las pruebas

Servidor con `npm run build` y `PORT=3002 node dist/src/main`. Base de datos `ecompacific`.

| # | Caso | Resultado esperado | Resultado obtenido |
|---:|---|---|---|
| 1 | `POST /api/productos` sin token | `401` | `401` ✅ |
| 2 | `POST` con token de `VENDEDOR` | `403` | `403` ✅ |
| 3 | Sin `nombre` | `400` con error | `400` ✅ |
| 4 | `precio` igual a 0 | `400` | `400` ✅ |
| 5 | `precio` negativo | `400` | `400` ✅ |
| 6 | `precio` no numérico | `400` | `400` ✅ |
| 7 | `cantidadDisponible` decimal | `400` | `400` ✅ |
| 8 | `cantidadDisponible` negativa | `400` | `400` ✅ |
| 9 | `imagenUrl` inválida | `400` | `400` ✅ |
| 10 | `idCategoria` inexistente | `400` | `400` ✅ |
| 11 | Campo desconocido | `400` | `400` ✅ |
| 12 | Petición válida con token `ADMIN` | `201` con producto | `201` ✅ |
| 13 | Consulta pública del producto creado | `200` | `200` ✅ |

### 1. Sin token

**Resultado:** `401 Unauthorized`

```json
{
  "message": "Token inválido o expirado",
  "error": "Unauthorized",
  "statusCode": 401
}
```

### 2. Con rol `VENDEDOR`

**Resultado:** `403 Forbidden`

```json
{
  "message": "No tienes permisos para acceder a este recurso",
  "error": "Forbidden",
  "statusCode": 403
}
```

### 3. Datos inválidos

`precio: 0`:

```json
{
  "message": ["El precio debe ser mayor que 0"],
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

`imagenUrl: "no-es-una-url"`:

```json
{
  "message": ["La URL de la imagen no es válida"],
  "error": "Bad Request",
  "statusCode": 400
}
```

`idCategoria: 999`:

```json
{
  "message": "La categoría con ID 999 no existe",
  "error": "Bad Request",
  "statusCode": 400
}
```

Campo desconocido:

```json
{
  "message": ["property campoExtra should not exist"],
  "error": "Bad Request",
  "statusCode": 400
}
```

### 4. Creación correcta

**Resultado:** `201 Created`

```json
{
  "success": true,
  "data": {
    "id": 5,
    "nombre": "Mouse Inalámbrico de Prueba",
    "imagenUrl": "https://images.unsplash.com/photo-1527814050087-3793815479db",
    "precio": 85000,
    "disponible": true,
    "descripcion": "Producto creado por la prueba automatizada de HU-04",
    "idCategoria": 1,
    "categoria": "Tecnología"
  },
  "timestamp": "2026-12-01T19:40:18.598Z",
  "path": "/api/productos"
}
```

El producto creado se consulta luego con `GET /api/productos/5` y devuelve `200` con `disponible: true`.

### 5. Nada se guarda con datos inválidos

Antes de la batería de pruebas había 4 productos y 4 inventarios. Tras los 10 intentos inválidos seguían siendo 4 y 4; solo el intento válido agregó un producto y su inventario.

## Conclusión

La creación de productos cumple lo pedido:

- Solo un administrador autenticado puede crear productos.
- Se validan obligatorios, categoría existente, URL de imagen, precio mayor que 0 y existencias enteras no negativas.
- Una creación válida responde `201` con el producto y su inventario guardados de forma atómica.
- Los errores son claros y no dejan registros parciales.

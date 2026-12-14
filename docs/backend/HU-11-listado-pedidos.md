# HU-11 — Listado y detalle administrativo de pedidos

## Alcance

Se agregaron dos consultas protegidas para administradores:

```text
GET /api/pedidos        → listado de pedidos, del más reciente al más antiguo
GET /api/pedidos/:id    → detalle con líneas, contacto e historial
```

Ambas exigen token de acceso con rol `ADMIN`. Un pedido sin sesión responde
`401` y un usuario autenticado con otro rol responde `403`.

## Contrato del listado

`GET /api/pedidos` — requiere `Authorization: Bearer <token>` de administrador.

Devuelve los pedidos ordenados por `fechaPedido` descendente. Si dos pedidos
comparten la misma fecha, el `id` descendente desempata.

```json
{
  "success": true,
  "data": [
    {
      "id": 12,
      "codigoSolicitud": "bbbb2222-2222-4222-8222-222222222222",
      "nombreComprador": "Comprador HU11",
      "telefonoComprador": "3009998877",
      "total": 50000,
      "estado": "pendiente",
      "fechaPedido": "2026-12-09T19:20:00.000Z",
      "fechaActualizacion": "2026-12-09T19:20:00.000Z"
    }
  ],
  "timestamp": "2026-12-09T19:20:00.500Z",
  "path": "/api/pedidos"
}
```

Cuando no hay pedidos devuelve `200` con `data: []`.

## Contrato del detalle

`GET /api/pedidos/:id` — requiere token de administrador.

```json
{
  "success": true,
  "data": {
    "id": 12,
    "codigoSolicitud": "bbbb2222-2222-4222-8222-222222222222",
    "nombreComprador": "Comprador HU11",
    "telefonoComprador": "3009998877",
    "total": 50000,
    "estado": "pendiente",
    "fechaPedido": "2026-12-09T19:20:00.000Z",
    "fechaActualizacion": "2026-12-09T19:20:00.000Z",
    "detalles": [
      {
        "idProducto": 2,
        "nombreProducto": "Mouse Inalámbrico",
        "precioUnitario": 50000,
        "cantidad": 1,
        "subtotal": 50000
      }
    ],
    "historial": [
      {
        "estadoAnterior": null,
        "estadoNuevo": "pendiente",
        "idUsuario": null,
        "fechaCambio": "2026-12-09T19:20:00.000Z"
      }
    ]
  },
  "timestamp": "2026-12-09T19:20:00.500Z",
  "path": "/api/pedidos/12"
}
```

El historial se devuelve en orden cronológico ascendente. El registro inicial
tiene `estadoAnterior = null` e `idUsuario = null` porque lo genera el propio
sistema al crear el pedido.

Si el pedido no existe responde `404` con
`El pedido con ID X no existe`.

## Autorización

| Caso | Resultado |
|---|---|
| Sin token | `401 Token inválido o expirado` |
| Token de `CLIENTE` o `VENDEDOR` | `403 No tienes permisos para acceder a este recurso` |
| Token de `ADMIN` | `200` |

La protección usa los guards globales `JwtAuthGuard` y `RolesGuard` con
`@Roles(RolUsuario.ADMIN)` y `@ApiBearerAuth()` para Swagger.

## Datos expuestos

Estas rutas son administrativas y sí incluyen los datos de contacto del
comprador (`nombreComprador` y `telefonoComprador`), necesarios para coordinar
la entrega contraentrega. La ruta pública `POST /api/pedidos` sigue sin
exponerlos.

## Pruebas automatizadas

```text
npm test -- --runInBand
```

```text
PASS src/modules/inventario/services/inventario.service.spec.ts
PASS src/modules/pedidos/services/pedidos.service.spec.ts
PASS src/modules/pedidos/dto/crear-pedido.dto.spec.ts
PASS src/modules/productos/services/productos.service.spec.ts
PASS src/modules/productos/dto/actualizar-existencias.dto.spec.ts
PASS src/modules/productos/dto/actualizar-visibilidad.dto.spec.ts
PASS src/modules/productos/dto/producto-respuesta.dto.spec.ts

Test Suites: 7 passed, 7 total
Tests:       56 passed, 56 total
```

Pruebas nuevas de HU-11:

- El listado devuelve los pedidos con sus datos de contacto.
- El listado devuelve `[]` cuando no hay pedidos.
- El detalle devuelve contacto, líneas e historial en orden cronológico.
- El detalle inexistente lanza `404`.

## Pruebas manuales contra la API

Servidor con `npm run build` y `PORT=3002 node dist/src/main`. Base `ecompacific`
con el producto 1 (stock 15) y el producto 2 (stock 10). Se creó un usuario
`CLIENTE` temporal para comprobar el `403` y se eliminó al terminar.

| # | Caso | Resultado esperado | Resultado obtenido |
| ---: | --- | --- | --- |
| 1 | `GET /pedidos` sin token | `401` | `401 Token inválido o expirado` ✅ |
| 2 | `GET /pedidos` con rol `CLIENTE` | `403` | `403 No tienes permisos...` ✅ |
| 3 | Crear dos pedidos de prueba | Dos `201` | `201/201` ✅ |
| 4 | Listado admin | Más reciente primero | `nuevo=0, antiguo=1` ✅ |
| 5 | Listado admin | Incluye contacto | `nombreComprador` y `telefonoComprador` ✅ |
| 6 | Detalle admin | Contacto, 1 línea y 1 registro de historial | `200`, contacto `3009998877`, líneas 1, historial 1 ✅ |
| 7 | Detalle inexistente | `404` | `404 El pedido con ID 999999 no existe` ✅ |
| 8 | Listado sin pedidos | `200` con `[]` | `200`, 0 elementos, 0 pedidos en BD ✅ |
| 9 | Limpieza | Stock restaurado y usuario temporal eliminado | Producto 1 en 15, producto 2 en 10 ✅ |

## Pendiente

- **HU-12:** transiciones de estado (`pendiente → confirmado → entregado`),
  cancelación, auditoría con el administrador y restitución única de stock.

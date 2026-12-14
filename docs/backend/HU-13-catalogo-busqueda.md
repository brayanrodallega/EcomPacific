# HU-13 — Catálogo con búsqueda por nombre y filtro por categoría

## Alcance

Se extendió el catálogo público:

```text
GET /api/productos?buscar=teclado&idCategoria=1
```

- `buscar`: texto libre que se compara contra el nombre sin distinguir
  mayúsculas ni minúsculas.
- `idCategoria`: filtra por categoría y se puede combinar con `buscar`.
- Siempre se excluyen los productos con `activo = false`.
- Si se envían los filtros vacíos, el backend los ignora y devuelve el catálogo
  completo de productos activos.

Además, cada producto del catálogo ahora expone su categoría:

```json
{
  "id": 1,
  "nombre": "Teclado Mecánico RGB",
  "imagenUrl": "https://ejemplo.com/teclado.jpg",
  "precio": 240000,
  "idCategoria": 1,
  "categoria": "Tecnología",
  "cantidadDisponible": 15,
  "disponible": true
}
```

## Parámetros

| Parámetro | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `buscar` | texto | No | Hasta 150 caracteres. Se recorta y, si queda vacío, se ignora |
| `idCategoria` | entero | No | Mayor o igual que 1. Vacío se ignora |

Cualquier otro parámetro de consulta responde `400` por el
`forbidNonWhitelisted` global. Valores como `idCategoria=abc` o
`idCategoria=0` también responden `400`.

## Reglas de negocio

- **Búsqueda sin distinguir mayúsculas:** se compara
  `LOWER(producto.nombre) LIKE LOWER('%texto%')`. `TeClAdO`, `teclado` y
  `TECLADO` devuelven lo mismo.
- **Coincidencia parcial:** busca el texto dentro del nombre, no solo al
  inicio.
- **Comodines escapados:** los caracteres `%`, `_` y `\` enviados por el
  usuario se escapan para que se traten como texto literal y no como comodines
  de SQL `LIKE`.
- **Categoría combinable:** `buscar` e `idCategoria` se aplican con `AND`.
- **Solo activos:** la condición `activo = true` está siempre presente. Un
  producto desactivado desaparece del catálogo y de cualquier búsqueda.
- **Limpiar filtros:** `?buscar=&idCategoria=` o `?buscar=%20%20` se interpretan
  como filtros ausentes y restauran el catálogo completo.
- **Categoría inexistente o sin coincidencias:** devuelve `200` con `[]`.

## Respuesta

`200 OK`

```json
{
  "success": true,
  "data": [ /* productos activos que cumplen los filtros */ ],
  "timestamp": "2026-12-09T20:30:00.000Z",
  "path": "/api/productos"
}
```

## Errores

| Situación | Estado | Mensaje |
|---|---|---|
| `idCategoria` no numérica o menor que 1 | `400` | Error de validación |
| `buscar` de más de 150 caracteres | `400` | Error de validación |
| Parámetro de consulta no permitido | `400` | Error de validación |

## Pruebas automatizadas

```text
npm test -- --runInBand
```

```text
PASS src/modules/productos/dto/filtros-catalogo.dto.spec.ts
PASS src/modules/productos/dto/producto-respuesta.dto.spec.ts
PASS src/modules/productos/services/productos.service.spec.ts
PASS src/modules/productos/dto/actualizar-existencias.dto.spec.ts
PASS src/modules/productos/dto/actualizar-visibilidad.dto.spec.ts

Test Suites: 5 passed, 5 total
Tests:       37 passed, 37 total
```

Pruebas nuevas de HU-13:

- DTO: acepta búsqueda y categoría combinadas, recorta espacios, ignora filtros
  vacíos, restaura el catálogo sin filtros y rechaza categoría no entera, menor
  que 1, búsqueda demasiado larga y campos extra.
- DTO de respuesta: expone `idCategoria` y `categoria`, y deja `null` cuando el
  producto no tiene categoría.
- Servicio: pasa los filtros al repositorio y restaura el catálogo cuando no hay
  filtros.

## Pruebas manuales contra la API

Servidor con `npm run build` y `PORT=3002 node dist/src/main`. Base `ecompacific`
con 4 productos activos, todos en la categoría 1 (`Tecnología`).

| # | Caso | Resultado esperado | Resultado obtenido |
| ---: | --- | --- | --- |
| 1 | Catálogo completo | 4 productos activos | `200`, ids `4,3,2,1` ✅ |
| 2 | Campos de categoría | `idCategoria` y `categoria` | Presentes, `categoria = Tecnología` ✅ |
| 3 | `buscar=teclado` / `TECLADO` / `TeClAdO` | Mismos resultados | `1`, `1`, `1` ✅ |
| 4 | Búsqueda sin coincidencias | `200` con `[]` | `200`, total 0 ✅ |
| 5 | `idCategoria=1` | Todos los de la categoría | `200`, ids `4,3,2,1` ✅ |
| 6 | `idCategoria=999999` | `200` con `[]` | `200`, total 0 ✅ |
| 7 | Búsqueda + categoría | Solo coincidencias | `TECLADO + 1 → 1`; `+ 999999 → 0` ✅ |
| 8 | Limpiar filtros | Catálogo completo | `buscar=&idCategoria=` → 4; espacios → 4 ✅ |
| 9 | Excluir inactivos | Producto 2 fuera | Catálogo `4,3,1` y búsqueda vacía ✅ |
| 10 | Reactivar producto | Producto 2 vuelve | Catálogo `4,3,2,1` y búsqueda 1 ✅ |
| 11 | Filtros inválidos | `400` | `abc → 400`, `0 → 400`, `orden → 400` ✅ |

## Notas de integración

- El frontend (#145) puede limpiar los filtros enviando los parámetros vacíos o
  simplemente omitiéndolos; ambos casos restauran el catálogo.
- La búsqueda se resuelve en la base de datos con `LOWER(...) LIKE` y no en
  memoria, para que siga funcionando con catálogos grandes.

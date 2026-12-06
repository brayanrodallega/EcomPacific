# HU-06. Visibilidad desde el panel

Tarea #102 de la HU-06 (#24). En Administración, Productos, Editar, el
selector Visibilidad muestra el estado que devuelve el detalle administrativo.
Guardar visibilidad pide confirmación y envía solo `{ activo: boolean }` al
endpoint `PATCH /api/productos/:id/visibilidad`. El botón de edición de datos
generales sigue separado. En caso de error no se muestra el cambio como
guardado y el selector vuelve al último valor confirmado.

## Pruebas realizadas

- `npm run build` y ESLint de los archivos TypeScript modificados pasaron.
- Prueba en Chromium sobre el build local, con API simulada: cargar estado
  inicial, cancelar sin solicitud, rechazar un guardado y recuperar el valor
  anterior, y desactivar/reactivar verificando el listado y el catálogo.
- Se comprobó que la solicitud incluye solo `activo`, sin tocar precio ni
  existencias. El lint global sigue señalando un error previo en
  `CatalogPage.tsx`; ese archivo no cambió.

## Comprobación en entorno de pruebas

1. Elige un producto de prueba activo y localízalo en el catálogo público.
2. En el panel, edítalo, escoge Inactivo y confirma Guardar visibilidad.
3. Vuelve a Productos: la fila debe decir Inactivo. Actualiza el catálogo
   público: el producto no debe aparecer.
4. Vuelve a editarlo, selecciona Activo y confirma. Comprueba que el listado
   dice Activo y que el producto reaparece en el catálogo.
5. Conserva una captura del panel y del catálogo para cada estado.
   No se ejecutaron escrituras en Railway durante esta revisión.

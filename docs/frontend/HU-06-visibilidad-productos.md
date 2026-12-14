# HU-06. Visibilidad desde el panel

Tarea #102 de la HU-06 (#24). En Administración, Productos, Editar, el
selector Visibilidad muestra el estado del detalle administrativo y está
debajo de Marca en el mismo formulario. Guardar cambios envía un único
`PATCH /api/productos/:id` con los campos modificados. Solo pide confirmación
si se cambia la visibilidad. Si el guardado falla, muestra el error y mantiene
el formulario abierto para corregir o reintentar, sin mostrar éxito.

## Evidencia

- El 6 de diciembre se verificó en Railway la primera versión (PR #125):
  la laptop de demo desapareció del catálogo al desactivarla y reapareció
  al activarla de nuevo. El producto quedó activo.
- Para el guardado unificado pasaron `npm run build` y ESLint de los archivos
  TypeScript modificados. El lint general tenía un error previo en
  `CatalogPage.tsx`.
- En Chromium con API simulada se verificó: botón único, posición del
  selector, formulario sin cambios, cancelación, error sin guardar, envío
  de Marca y Visibilidad juntos, reactivación, guardado de solo precio, y
  reflejo del cambio en el panel y catálogo. No se hicieron escrituras en
  Railway con la versión unificada.

## Comprobación de la versión unificada en entorno de pruebas

1. En Productos, edita un producto de demo activo. Escoge Inactivo y confirma
   Guardar cambios.
2. Comprueba que el listado diga Inactivo y que el producto no salga en el
   catálogo público. Reactívalo con el mismo botón y verifica que reaparezca.
3. Guarda otro campo sin cambiar Visibilidad y confirma que el estado se
   conserva y no aparece el diálogo de visibilidad.

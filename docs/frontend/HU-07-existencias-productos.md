# HU-07. Ajustar existencias desde el panel

Tarea #104 de la HU-07 (#25). En Administración, Productos, Editar, el campo
Existencias carga el valor administrativo y usa el mismo botón Guardar cambios.
El PATCH general envía `cantidadDisponible` únicamente cuando cambia; no
altera por sí mismo precio, marca ni visibilidad. Esta pantalla edita el
inventario que expone el detalle administrativo; el catálogo calcula
disponibilidad según el stock total de los almacenes.

## Verificación local

- Pasaron el build y el lint de los archivos modificados.
- Chromium, con API simulada: guardar cero y recargar conserva el valor.
  Para un producto activo con un inventario, con cero se sigue viendo en
  el catálogo como Agotado; al restaurar las unidades vuelve a Disponible.
- El formulario rechazó negativos, decimales, valores vacíos y cantidades
  fuera del rango de almacenamiento. Si el servidor rechazó un guardado,
  conservó el número escrito y no mostró un guardado exitoso.
- Guardar existencias o editar únicamente el precio envía solo el campo
  esperado. No se hicieron escrituras en Railway.

## Prueba en Railway tras el despliegue

Con un producto activo de demo y un solo inventario, anota su cantidad inicial,
guarda cero y vuelve a abrir la edición. Comprueba que el cero persiste y que
el producto aparece como Agotado en el catálogo. Prueba un número negativo y
uno decimal sin guardar cambios válidos; restaura la cantidad inicial al acabar.

# HU-09. Editar y revisar el carrito

Tarea #119 de la HU-09 (#27). El contador abre el carrito. Cada renglón
muestra el producto, el precio unitario, la cantidad y el subtotal. El
resumen muestra el total estimado en COP y las condiciones: recogida
en tienda y pago contraentrega. No se registra ningún pedido.

Al abrir el carrito y al pulsar Revisar precios y existencias se consulta
`GET /api/productos/:id` para cada renglón. Si cambia el precio o el stock
conocido, el cambio se muestra para revisión. Si no hay stock suficiente,
el comprador ajusta la cantidad; nunca se recorta automáticamente. Los
agotados o inactivos no se consideran revisados y pueden quitarse. Si la
consulta falla, se mantiene el renglón y se puede reintentar.

Los carritos de la HU-08 se conservan al actualizar la página. Si un
renglón anterior no tiene una referencia de stock guardada, no se inventa
una comparación histórica: sí se valida su cantidad contra el stock actual.
El precio guardado se usa para el total estimado hasta aceptar un cambio.

## Verificación local

- Build y lint generales pasaron.
- Chromium con API simulada: enlace, productos, totales en COP, cantidades
  válidas, recuperación al recargar, cambio de precio que requiere
  aceptación, disminución de stock sin recorte automático, error temporal,
  producto no encontrado, eliminación y estado vacío persistente.
- Solo se usaron solicitudes GET contra la API. No se hicieron pruebas de
  escritura ni de creación de pedidos contra Railway.

## Prueba en la demo

Agrega un producto, abre Carrito, cambia la cantidad y comprueba subtotal y
total. Recarga, quita el producto y confirma el estado vacío. Para simular
actualizaciones usa solo productos de prueba y restaura sus datos originales.

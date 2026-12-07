# HU-08. Agregar productos al carrito

Tarea #111 de la HU-08 (#26). El catálogo y el detalle permiten agregar
productos disponibles. Repetir un producto incrementa su cantidad en el
mismo renglón en vez de duplicarlo. El botón se deshabilita para agotados
y cuando la selección alcanza el stock conocido. El aviso de adición
aclara que el carrito no reserva inventario.

La selección persistida contiene ID, cantidad y una copia del precio
unitario inicial para comparar cambios en la HU-09. No hay datos
personales, pedidos ni escrituras en la API. El indicador de la cabecera
señala las unidades totales. La pantalla para revisar y editar queda en
la tarea #119 y debe reconsultar el precio y stock antes de continuar.

## Verificación local

- Pasaron `npm run build` y `npm run lint`.
- Chromium con API simulada: agregar desde catálogo y detalle, sumar en
  un solo renglón, limitar por stock, deshabilitar agotados, mantener el
  contador al recargar y usar solo solicitudes GET contra la API.
- Se verificó el contenido del almacenamiento: solo identificadores,
  unidades y precio unitario de la selección.

## Prueba tras desplegar

1. En una ventana de prueba, agrega un producto disponible desde el catálogo.
2. Abre el mismo producto y agrégalo desde el detalle si tiene más de una
   unidad. Comprueba el contador, el aviso y el límite.
3. Recarga y confirma que el contador se mantiene. Un producto agotado
   debe tener el botón deshabilitado.

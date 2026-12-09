-- =====================================================================
-- [HU-06] Preparar datos de prueba de visibilidad (#106) - PR #150
-- =====================================================================
-- OBJETIVO      : Dejar dos productos ficticios, uno activo y otro inactivo, ambos con stock
--                 (para que la visibilidad no se confunda con estar agotado).
-- SOLO LOCAL    : Base MySQL local, vacia y desechable, creada con las migraciones actuales
--                 de sprint-4. No usar Railway ni datos reales.
-- QUE HACE      : * No cambia el esquema (producto.activo ya existe por migracion).
--                 * No borra ni actualiza nada; no crea ni borra clientes ni pedidos.
--                 * Solo inserta lo que no exista (por nombre, sin IDs fijos).
-- SUPUESTOS A CONFIRMAR con DESCRIBE (ajustar si los nombres difieren):
--                 categorias(id, nombre, descripcion)
--                 producto(id, nombre, descripcion, precio, imagenUrl, idCategoria, activo)
--                 inventario(idProducto, cantidadDisponible)
-- COMO EJECUTAR : mysql -u <usuario> -p <base_local> < HU-06_datos_prueba_visibilidad.sql
-- RESTAURAR     : volver a crear la base desechable con las migraciones y ejecutar de nuevo
--                 este script.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. CATEGORIA Y PRODUCTOS DE PRUEBA
-- ---------------------------------------------------------------------
INSERT INTO categorias (nombre, descripcion)
SELECT 'Categoria prueba HU-06', 'Categoria para la prueba de visibilidad'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM categorias WHERE nombre = 'Categoria prueba HU-06');

INSERT INTO producto (nombre, descripcion, precio, imagenUrl, idCategoria, activo)
SELECT 'Producto activo visibilidad HU-06', 'Producto ficticio ACTIVO (debe verse en el catalogo)', 30.00,
       'https://example.com/img/hu06-activo.jpg', c.id, 1
FROM categorias c
WHERE c.nombre = 'Categoria prueba HU-06'
  AND NOT EXISTS (SELECT 1 FROM producto WHERE nombre = 'Producto activo visibilidad HU-06');

INSERT INTO producto (nombre, descripcion, precio, imagenUrl, idCategoria, activo)
SELECT 'Producto inactivo visibilidad HU-06', 'Producto ficticio INACTIVO (no debe verse en el catalogo)', 60.00,
       'https://example.com/img/hu06-inactivo.jpg', c.id, 0
FROM categorias c
WHERE c.nombre = 'Categoria prueba HU-06'
  AND NOT EXISTS (SELECT 1 FROM producto WHERE nombre = 'Producto inactivo visibilidad HU-06');

-- Ambos con stock 10
INSERT INTO inventario (idProducto, cantidadDisponible)
SELECT p.id, 10 FROM producto p
WHERE p.nombre IN ('Producto activo visibilidad HU-06', 'Producto inactivo visibilidad HU-06')
  AND NOT EXISTS (SELECT 1 FROM inventario i WHERE i.idProducto = p.id);

-- ---------------------------------------------------------------------
-- 2. ESTADO INICIAL (anotar en el PR los IDs generados)
-- ---------------------------------------------------------------------
SELECT p.id, p.nombre, p.precio, i.cantidadDisponible AS existencias, p.activo
FROM producto p
LEFT JOIN inventario i ON i.idProducto = p.id
WHERE p.nombre IN ('Producto activo visibilidad HU-06', 'Producto inactivo visibilidad HU-06')
ORDER BY p.activo DESC;
-- Esperado: activo = 1 con existencias 10 | inactivo = 0 con existencias 10.

-- ---------------------------------------------------------------------
-- 3. COMPROBAR EN LA APLICACION LOCAL (backend/panel apuntando a la base local)
-- ---------------------------------------------------------------------
--  a) Catalogo publico: aparece 'Producto activo visibilidad HU-06' y NO aparece el inactivo.
--  b) Administracion: el producto inactivo SI se puede consultar.
--  Anotar en el PR el resultado de a) y b).

-- ---------------------------------------------------------------------
-- 4. PEDIDO DE PRUEBA QUE REFERENCIA EL PRODUCTO DESACTIVADO (caso aparte)
-- ---------------------------------------------------------------------
-- Si YA existe un pedido de prueba que referencia el producto que se va a desactivar,
-- verificar ese caso por separado (solo lectura). Ajustar los nombres de tablas/columnas
-- de pedidos al esquema vigente:
-- SELECT dp.* FROM <tabla_detalle_pedido> dp WHERE dp.idProducto = <id del producto>;
-- Si no existe, NO crear ni borrar clientes ni pedidos: no es necesario para esta prueba.

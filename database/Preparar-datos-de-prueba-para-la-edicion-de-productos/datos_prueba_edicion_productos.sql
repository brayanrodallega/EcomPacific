-- =====================================================================
-- [HU-05] Preparar datos de prueba para la edicion de productos (#89) - PR #149
-- =====================================================================
-- OBJETIVO      : Dejar DOS productos de prueba (uno activo y uno inactivo) y DOS categorias
--                 validas para probar el cambio de categoria al editar.
-- SOLO PREPARA  : este script solo prepara los datos. La EDICION se hace desde el panel o la
--                 API local, nunca desde este SQL.
-- SOLO LOCAL    : Base MySQL local, vacia y desechable, creada con las migraciones actuales
--                 de sprint-4 (mismo esquema que el #148). No usar Railway ni datos reales.
-- QUE HACE      : * No cambia el esquema. No borra ni actualiza nada.
--                 * Solo inserta lo que no exista (por nombre, sin IDs fijos).
-- SUPUESTOS A CONFIRMAR con DESCRIBE (ajustar si los nombres difieren):
--                 categorias(id, nombre, descripcion)
--                 producto(id, nombre, descripcion, precio, imagenUrl, idCategoria, activo)
--                 inventario(idProducto, cantidadDisponible)
-- COMO EJECUTAR : mysql -u <usuario> -p <base_local> < HU-05_datos_prueba_edicion_productos.sql
-- RESTABLECER   : volver a crear la base desechable con las migraciones y ejecutar de nuevo
--                 este script (no se restablece con UPDATE).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. DOS CATEGORIAS DE PRUEBA (A: la inicial; B: destino del cambio de categoria)
-- ---------------------------------------------------------------------
INSERT INTO categorias (nombre, descripcion)
SELECT 'Categoria A prueba HU-05', 'Categoria inicial de los productos de prueba'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM categorias WHERE nombre = 'Categoria A prueba HU-05');

INSERT INTO categorias (nombre, descripcion)
SELECT 'Categoria B prueba HU-05', 'Segunda categoria valida para probar el cambio de categoria'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM categorias WHERE nombre = 'Categoria B prueba HU-05');

-- ---------------------------------------------------------------------
-- 2. DOS PRODUCTOS DE PRUEBA (ambos en la categoria A)
-- ---------------------------------------------------------------------
INSERT INTO producto (nombre, descripcion, precio, imagenUrl, idCategoria, activo)
SELECT 'Producto activo prueba HU-05', 'Descripcion inicial (activo)', 30.00,
       'https://example.com/img/hu05-activo.jpg', c.id, 1
FROM categorias c
WHERE c.nombre = 'Categoria A prueba HU-05'
  AND NOT EXISTS (SELECT 1 FROM producto WHERE nombre = 'Producto activo prueba HU-05');

INSERT INTO producto (nombre, descripcion, precio, imagenUrl, idCategoria, activo)
SELECT 'Producto inactivo prueba HU-05', 'Descripcion inicial (inactivo)', 60.00,
       'https://example.com/img/hu05-inactivo.jpg', c.id, 0
FROM categorias c
WHERE c.nombre = 'Categoria A prueba HU-05'
  AND NOT EXISTS (SELECT 1 FROM producto WHERE nombre = 'Producto inactivo prueba HU-05');

-- Existencias (inventario) de cada producto
INSERT INTO inventario (idProducto, cantidadDisponible)
SELECT p.id, 10 FROM producto p
WHERE p.nombre = 'Producto activo prueba HU-05'
  AND NOT EXISTS (SELECT 1 FROM inventario i WHERE i.idProducto = p.id);

INSERT INTO inventario (idProducto, cantidadDisponible)
SELECT p.id, 6 FROM producto p
WHERE p.nombre = 'Producto inactivo prueba HU-05'
  AND NOT EXISTS (SELECT 1 FROM inventario i WHERE i.idProducto = p.id);

-- ---------------------------------------------------------------------
-- 3. VALORES INICIALES (anotar en el PR los IDs generados)
-- ---------------------------------------------------------------------
SELECT p.id, p.nombre, p.descripcion, p.precio, p.imagenUrl,
       c.nombre AS categoria, i.cantidadDisponible AS existencias, p.activo
FROM producto p
JOIN categorias c ON c.id = p.idCategoria
LEFT JOIN inventario i ON i.idProducto = p.id
WHERE p.nombre IN ('Producto activo prueba HU-05', 'Producto inactivo prueba HU-05')
ORDER BY p.nombre;
-- Esperado al preparar:
--   Producto activo prueba HU-05   | Descripcion inicial (activo)   | 30.00 | hu05-activo.jpg   | Categoria A | 10 | activo = 1
--   Producto inactivo prueba HU-05 | Descripcion inicial (inactivo) | 60.00 | hu05-inactivo.jpg | Categoria A |  6 | activo = 0
-- Categoria destino para el cambio: 'Categoria B prueba HU-05'.

-- ---------------------------------------------------------------------
-- 4. EDITAR DESDE EL PANEL O LA API LOCAL (no desde este SQL)
-- ---------------------------------------------------------------------
-- Elegir UN producto (por ejemplo el activo) y editarlo: nombre, descripcion, precio,
-- imagen, categoria (a 'Categoria B prueba HU-05') y existencias. El otro NO se toca.
-- Anotar en el PR que producto se edito y los valores nuevos.

-- ---------------------------------------------------------------------
-- 5. VERIFICAR (ejecutar tras editar). Reemplazar los NULL por los IDs anotados en la seccion 3.
-- ---------------------------------------------------------------------
SET @id_editado = NULL;   -- id del producto que se edito
SET @id_otro    = NULL;   -- id del producto que NO se edito

-- 5.1 El producto editado debe mostrar los valores nuevos (en SU propio registro)
SELECT p.id, p.nombre, p.descripcion, p.precio, p.imagenUrl,
       c.nombre AS categoria, i.cantidadDisponible AS existencias, p.activo
FROM producto p
JOIN categorias c ON c.id = p.idCategoria
LEFT JOIN inventario i ON i.idProducto = p.id
WHERE p.id = @id_editado;

-- 5.2 El otro producto debe seguir igual. Ejecutar SOLO la consulta que corresponda al
--     producto que NO se edito; esperado: 'OK (sin cambios)'.
-- Si el no editado es el ACTIVO:
SELECT IF(COUNT(*) = 1, 'OK (sin cambios)', 'ERROR: cambio') AS resultado
FROM producto p
JOIN categorias c ON c.id = p.idCategoria
LEFT JOIN inventario i ON i.idProducto = p.id
WHERE p.id = @id_otro
  AND p.nombre = 'Producto activo prueba HU-05' AND p.descripcion = 'Descripcion inicial (activo)'
  AND p.precio = 30.00 AND p.imagenUrl = 'https://example.com/img/hu05-activo.jpg'
  AND c.nombre = 'Categoria A prueba HU-05' AND i.cantidadDisponible = 10 AND p.activo = 1;
-- Si el no editado es el INACTIVO:
SELECT IF(COUNT(*) = 1, 'OK (sin cambios)', 'ERROR: cambio') AS resultado
FROM producto p
JOIN categorias c ON c.id = p.idCategoria
LEFT JOIN inventario i ON i.idProducto = p.id
WHERE p.id = @id_otro
  AND p.nombre = 'Producto inactivo prueba HU-05' AND p.descripcion = 'Descripcion inicial (inactivo)'
  AND p.precio = 60.00 AND p.imagenUrl = 'https://example.com/img/hu05-inactivo.jpg'
  AND c.nombre = 'Categoria A prueba HU-05' AND i.cantidadDisponible = 6 AND p.activo = 0;

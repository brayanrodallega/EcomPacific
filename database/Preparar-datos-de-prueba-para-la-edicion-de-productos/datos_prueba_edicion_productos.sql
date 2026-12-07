-- =====================================================================
-- [HU-05] Preparar datos de prueba para la edicion de productos (#89)
-- Base de datos: e_commercePacific  (usar una BASE DE PRUEBAS)
-- Reutiliza esquema y categorias de HU-04 (categorias 4001 y 4002, columna activo).
-- Solo toca IDs de prueba: productos 5001/5002, almacen 5001, categorias 4001/4002.
-- Re-ejecutable.
-- =====================================================================

USE e_commercePacific;

-- ---------------------------------------------------------------------
-- 0. Esquema de HU-04: columna "activo" y categorias de prueba
--    (se crean solo si faltan, asi este script tambien funciona solo)
-- ---------------------------------------------------------------------
SET @existe := (SELECT COUNT(*) FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = 'e_commercePacific'
                  AND TABLE_NAME = 'Producto' AND COLUMN_NAME = 'activo');
SET @ddl := IF(@existe = 0,
    'ALTER TABLE Producto ADD COLUMN activo TINYINT(1) NOT NULL DEFAULT 1',
    'SELECT ''columna activo ya existe''');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

INSERT INTO Categorias (idCategoria, nombre, descripcion) VALUES
(4001, 'Categoria Prueba A', 'Categoria de prueba para HU-04 / HU-05'),
(4002, 'Categoria Prueba B', 'Segunda categoria de prueba (cambio de categoria en HU-05)')
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), descripcion = VALUES(descripcion);

-- ---------------------------------------------------------------------
-- 1. LIMPIEZA Y DATOS INICIALES
-- ---------------------------------------------------------------------
DELETE FROM Inventario WHERE idProducto IN (5001, 5002);
DELETE FROM Producto   WHERE idProducto IN (5001, 5002);
DELETE FROM Almacenes  WHERE idAlmacen = 5001;

INSERT INTO Almacenes (idAlmacen, nombre, codigo, ciudad, pais, capacidad, idEstadoAlmacen)
VALUES (5001, 'Almacen Pruebas HU-05', 'ALM-HU05', 'Guayaquil', 'Ecuador', 1000, 1);

INSERT INTO Producto (idProducto, imagenUrl, precio, nombre, descripcion, marca, idCategoria, activo) VALUES
(5001, 'https://example.com/img/hu05-activo.jpg',   30.00, 'Camiseta Edicion HU05',
       'Producto ACTIVO para editar',   'Pacific', 4001, 1),
(5002, 'https://example.com/img/hu05-inactivo.jpg', 60.00, 'Chaqueta Edicion HU05',
       'Producto INACTIVO para editar', 'Pacific', 4001, 0);

INSERT INTO Inventario (idProducto, idAlmacen, ubicacionAlmacen, cantidadDisponible, stockMinimo) VALUES
(5001, 5001, 'F-01', 10, 1),
(5002, 5001, 'F-02',  6, 1);

-- ---------------------------------------------------------------------
-- 2. VALORES INICIALES DOCUMENTADOS
-- ---------------------------------------------------------------------
-- Criterio 1: producto activo y otro inactivo disponibles
-- Criterio 2: segunda categoria valida (4002) para probar el cambio de categoria


-- ---------------------------------------------------------------------
-- 3. PRUEBA: los cambios se guardan en el producto CORRECTO
-- ---------------------------------------------------------------------
-- 3.1 Foto del producto que NO se edita (5002) para comparar despues
DROP TEMPORARY TABLE IF EXISTS snap_5002;
CREATE TEMPORARY TABLE snap_5002 AS
SELECT p.idProducto, p.nombre, p.descripcion, p.precio, p.imagenUrl, p.idCategoria, p.activo,
       i.cantidadDisponible
FROM Producto p JOIN Inventario i ON i.idProducto = p.idProducto
WHERE p.idProducto = 5002;

-- 3.2 Editar SOLO el producto 5001 (simula el formulario de edicion)
START TRANSACTION;
UPDATE Producto
SET nombre = 'Camiseta Editada HU05',
    descripcion = 'Descripcion editada',
    precio = 35.50,
    imagenUrl = 'https://example.com/img/hu05-editado.jpg',
    idCategoria = 4002
WHERE idProducto = 5001;
UPDATE Inventario SET cantidadDisponible = 20
WHERE idProducto = 5001 AND idAlmacen = 5001;
COMMIT;

-- 3.3 El producto 5001 debe mostrar los valores nuevos (categoria B, precio 35.50, stock 20)
SELECT p.idProducto, p.nombre, p.descripcion, p.precio, p.imagenUrl,
       c.nombre AS categoria, i.cantidadDisponible AS existencias, p.activo
FROM Producto p
JOIN Categorias c ON c.idCategoria = p.idCategoria
JOIN Inventario i ON i.idProducto = p.idProducto
WHERE p.idProducto = 5001;

-- 3.4 El producto 5002 NO debe haber cambiado: debe devolver "OK (sin cambios)"
SELECT IF(COUNT(*) = 1, 'OK (sin cambios)', 'ERROR: el producto 5002 cambio') AS resultado
FROM snap_5002 s
JOIN Producto   p ON p.idProducto = s.idProducto
JOIN Inventario i ON i.idProducto = p.idProducto
WHERE p.nombre = s.nombre AND p.descripcion = s.descripcion AND p.precio = s.precio
  AND p.imagenUrl = s.imagenUrl AND p.idCategoria = s.idCategoria AND p.activo = s.activo
  AND i.cantidadDisponible = s.cantidadDisponible;

-- 3.5 Editar el producto INACTIVO conserva su estado (descomentar para probar)
-- UPDATE Producto SET precio = 65.00 WHERE idProducto = 5002;
-- SELECT idProducto, precio, activo FROM Producto WHERE idProducto = 5002;  -- activo sigue en 0

-- 3.6 Prueba negativa: categoria inexistente debe FALLAR por la llave foranea
-- UPDATE Producto SET idCategoria = 99999 WHERE idProducto = 5001;

-- ---------------------------------------------------------------------
-- 4. COMO RESTAURAR PARA REPETIR LAS PRUEBAS
--    (opcion A: sin recrear; opcion B: volver a ejecutar este script completo)
-- ---------------------------------------------------------------------
-- Opcion A:
-- UPDATE Producto SET nombre='Camiseta Edicion HU05', descripcion='Producto ACTIVO para editar',
--        precio=30.00, imagenUrl='https://example.com/img/hu05-activo.jpg', idCategoria=4001, activo=1
--  WHERE idProducto = 5001;
-- UPDATE Producto SET nombre='Chaqueta Edicion HU05', descripcion='Producto INACTIVO para editar',
--        precio=60.00, imagenUrl='https://example.com/img/hu05-inactivo.jpg', idCategoria=4001, activo=0
--  WHERE idProducto = 5002;
-- UPDATE Inventario SET cantidadDisponible = 10 WHERE idProducto = 5001 AND idAlmacen = 5001;
-- UPDATE Inventario SET cantidadDisponible =  6 WHERE idProducto = 5002 AND idAlmacen = 5001;

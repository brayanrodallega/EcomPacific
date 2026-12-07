-- =====================================================================
-- [HU-04] Verificar el modelo de datos para crear productos (#85)
-- Base de datos: e_commercePacific  (usar una BASE DE PRUEBAS)
-- Script a enlazar en el issue. Re-ejecutable.
-- =====================================================================

USE e_commercePacific;

-- ---------------------------------------------------------------------
-- 0. Estado de publicacion: el esquema original NO lo tenia.
--    Se agrega la columna "activo" (1 = publicado, 0 = no publicado) solo si falta.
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

-- Verificacion automatica: todas las filas deben decir OK.
SELECT e.campo, e.tabla, e.columna,
       IF(c.COLUMN_NAME IS NULL, 'FALTA', 'OK') AS resultado,
       c.COLUMN_TYPE AS tipo
FROM (
    SELECT 'nombre' AS campo, 'Producto' AS tabla, 'nombre' AS columna
    UNION ALL SELECT 'descripcion',  'Producto',   'descripcion'
    UNION ALL SELECT 'categoria',    'Producto',   'idCategoria'
    UNION ALL SELECT 'URL imagen',   'Producto',   'imagenUrl'
    UNION ALL SELECT 'precio',       'Producto',   'precio'
    UNION ALL SELECT 'existencias',  'Inventario', 'cantidadDisponible'
    UNION ALL SELECT 'publicacion',  'Producto',   'activo'
) e
LEFT JOIN information_schema.COLUMNS c
       ON c.TABLE_SCHEMA = 'e_commercePacific'
      AND c.TABLE_NAME = e.tabla AND c.COLUMN_NAME = e.columna;

-- ---------------------------------------------------------------------
-- 2. CRITERIO 2: la categoria debe existir en la base de datos
-- ---------------------------------------------------------------------
-- Producto.idCategoria tiene FOREIGN KEY a Categorias, por lo que el motor
-- rechaza una categoria inexistente. Categorias de prueba reutilizables
-- (se crean o se restablecen; NO se borran al re-ejecutar):
INSERT INTO Categorias (idCategoria, nombre, descripcion) VALUES
(4001, 'Categoria Prueba A', 'Categoria de prueba para HU-04 / HU-05'),
(4002, 'Categoria Prueba B', 'Segunda categoria de prueba (cambio de categoria en HU-05)')
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), descripcion = VALUES(descripcion);

-- ---------------------------------------------------------------------
-- 3. PRUEBA DE REGISTRO (simula el formulario de "Crear productos")
--    Las existencias viven en Inventario, asi que el alta debe escribir
--    en AMBAS tablas dentro de una transaccion.
-- ---------------------------------------------------------------------
DELETE FROM Inventario WHERE idProducto = 4001;
DELETE FROM Producto   WHERE idProducto = 4001;
DELETE FROM Almacenes  WHERE idAlmacen  = 4001;

INSERT INTO Almacenes (idAlmacen, nombre, codigo, ciudad, pais, capacidad, idEstadoAlmacen)
VALUES (4001, 'Almacen Pruebas HU-04', 'ALM-HU04', 'Guayaquil', 'Ecuador', 1000, 1);

START TRANSACTION;
INSERT INTO Producto (idProducto, imagenUrl, precio, nombre, descripcion, marca, idCategoria, activo)
VALUES (4001, 'https://example.com/img/hu04.jpg', 19.99,
        'Producto Formulario HU04', 'Producto creado desde la prueba del formulario',
        'Pacific', 4001, 1);
INSERT INTO Inventario (idProducto, idAlmacen, ubicacionAlmacen, cantidadDisponible, stockMinimo)
VALUES (4001, 4001, 'E-01', 12, 1);
COMMIT;

-- Comprobacion: debe devolver los 7 datos del formulario
SELECT p.idProducto, p.nombre, p.descripcion, c.nombre AS categoria,
       p.imagenUrl, p.precio, i.cantidadDisponible AS existencias, p.activo
FROM Producto p
JOIN Categorias c ON c.idCategoria = p.idCategoria
JOIN Inventario i ON i.idProducto = p.idProducto
WHERE p.idProducto = 4001;


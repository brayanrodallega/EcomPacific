-- =====================================================================
-- [HU-07] Preparar datos de prueba y revisar consistencia del inventario (#108)
-- Base de datos: e_commercePacific  (usar una BASE DE PRUEBAS, no produccion)
-- IDs de prueba en el rango 7001+ (re-ejecutable: limpia y recrea).
-- Ejecutar con el cliente mysql (usa DELIMITER) o MySQL Workbench.
-- Requiere MySQL 8.0.16+ para que los CHECK se apliquen.
-- =====================================================================

USE e_commercePacific;

-- ---------------------------------------------------------------------
-- 1. VERIFICACION DEL MODELO
-- ---------------------------------------------------------------------
-- Inventario.cantidadDisponible es INT NOT NULL DEFAULT 0:
--   * SI admite stock cero (0 es un valor valido).
--   * PERO tambien admite negativos (INT con signo, sin restriccion)
--     -> un ajuste incompatible (ej. restar 5 a un stock de 3) dejaria -2.
-- Lo mismo aplica a stockMinimo. El mecanismo definido abajo (secciones 2 y 3)
-- lo evita en dos capas:
--   Capa 1: restricciones CHECK (el motor rechaza valores negativos).
--   Capa 2: procedimiento sp_ajustar_existencias (unica via para ajustar stock,
--           rechaza con mensaje claro si el resultado seria negativo).

-- ---------------------------------------------------------------------
-- 2. CAPA 1: CHECK (solo se crean si no existen)
-- ---------------------------------------------------------------------
SET @ck1 := (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
             WHERE CONSTRAINT_SCHEMA = 'e_commercePacific' AND TABLE_NAME = 'Inventario'
               AND CONSTRAINT_NAME = 'chk_inventario_cantidad_no_negativa');
SET @ddl1 := IF(@ck1 = 0,
  'ALTER TABLE Inventario ADD CONSTRAINT chk_inventario_cantidad_no_negativa CHECK (cantidadDisponible >= 0)',
  'SELECT ''chk cantidad ya existe''');
PREPARE s1 FROM @ddl1; EXECUTE s1; DEALLOCATE PREPARE s1;

SET @ck2 := (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
             WHERE CONSTRAINT_SCHEMA = 'e_commercePacific' AND TABLE_NAME = 'Inventario'
               AND CONSTRAINT_NAME = 'chk_inventario_stockminimo_no_negativo');
SET @ddl2 := IF(@ck2 = 0,
  'ALTER TABLE Inventario ADD CONSTRAINT chk_inventario_stockminimo_no_negativo CHECK (stockMinimo >= 0)',
  'SELECT ''chk stockMinimo ya existe''');
PREPARE s2 FROM @ddl2; EXECUTE s2; DEALLOCATE PREPARE s2;

-- ---------------------------------------------------------------------
-- 3. CAPA 2: procedimiento unico para ajustar existencias
--    delta positivo = entrada, delta negativo = salida.
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_ajustar_existencias;
DELIMITER $$
CREATE PROCEDURE sp_ajustar_existencias(
    IN p_idProducto INT,
    IN p_idAlmacen  INT,
    IN p_delta      INT
)
BEGIN
    DECLARE v_actual INT;

    START TRANSACTION;

    SELECT cantidadDisponible INTO v_actual
    FROM Inventario
    WHERE idProducto = p_idProducto AND idAlmacen = p_idAlmacen
    FOR UPDATE;

    IF v_actual IS NULL THEN
        ROLLBACK;
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No existe inventario para ese producto y almacen';
    ELSEIF v_actual + p_delta < 0 THEN
        ROLLBACK;
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ajuste incompatible: la existencia resultante seria negativa';
    ELSE
        UPDATE Inventario
        SET cantidadDisponible = v_actual + p_delta
        WHERE idProducto = p_idProducto AND idAlmacen = p_idAlmacen;
        COMMIT;
    END IF;
END$$
DELIMITER ;

-- ---------------------------------------------------------------------
-- 4. LIMPIEZA Y DATOS DE PRUEBA
-- ---------------------------------------------------------------------
DELETE FROM Inventario WHERE idProducto IN (7001, 7002, 7003);
DELETE FROM Producto   WHERE idProducto IN (7001, 7002, 7003);
DELETE FROM Almacenes  WHERE idAlmacen = 7001;
DELETE FROM Categorias WHERE idCategoria = 7001;

INSERT INTO Categorias (idCategoria, nombre, descripcion)
VALUES (7001, 'Pruebas HU-07', 'Categoria solo para pruebas de inventario');

INSERT INTO Almacenes (idAlmacen, nombre, codigo, ciudad, pais, capacidad, idEstadoAlmacen)
VALUES (7001, 'Almacen Pruebas HU-07', 'ALM-HU07', 'Guayaquil', 'Ecuador', 1000, 1);

INSERT INTO Producto (idProducto, imagenUrl, precio, nombre, descripcion, marca, idCategoria) VALUES
(7001, NULL, 25.00, 'Camiseta Pacific HU07', 'Existencia positiva alta',   'Pacific', 7001),
(7002, NULL, 40.00, 'Gorra Pacific HU07',    'Existencia positiva minima',  'Pacific', 7001),
(7003, NULL, 60.00, 'Botella Pacific HU07',  'Existencia cero',             'Pacific', 7001);

INSERT INTO Inventario (idProducto, idAlmacen, ubicacionAlmacen, cantidadDisponible, stockMinimo) VALUES
(7001, 7001, 'C-01', 15, 2),
(7002, 7001, 'C-02',  1, 1),
(7003, 7001, 'C-03',  0, 1);

-- ---------------------------------------------------------------------
-- 5. VALORES INICIALES (baseline)
-- ---------------------------------------------------------------------
-- | idProducto | Nombre                | Stock | stockMinimo | Caso                    |
-- |------------|-----------------------|-------|-------------|-------------------------|
-- | 7001       | Camiseta Pacific HU07 |  15   |      2      | Positiva alta           |
-- | 7002       | Gorra Pacific HU07    |   1   |      1      | Positiva minima         |
-- | 7003       | Botella Pacific HU07  |   0   |      1      | Cero (modelo lo admite) |
-- Almacen: 7001

-- ---------------------------------------------------------------------
-- 6. COMO REPRODUCIR (pruebas de consistencia)
-- ---------------------------------------------------------------------
-- Ejecutar cada llamada y comparar con el resultado esperado.

-- 6.1 Entrada a stock cero (0 -> 5): debe PERMITIR
-- CALL sp_ajustar_existencias(7003, 7001, 5);

-- 6.2 Salida hasta llegar a cero (1 -> 0): debe PERMITIR
-- CALL sp_ajustar_existencias(7002, 7001, -1);

-- 6.3 Salida mayor a la existencia (15 - 20): debe RECHAZAR
--     Error esperado: "Ajuste incompatible: la existencia resultante seria negativa"
-- CALL sp_ajustar_existencias(7001, 7001, -20);

-- 6.4 Salida sobre stock cero (0 - 1): debe RECHAZAR
-- CALL sp_ajustar_existencias(7003, 7001, -1);

-- 6.5 UPDATE directo con valor negativo: debe RECHAZAR por el CHECK
--     Error esperado: "Check constraint 'chk_inventario_cantidad_no_negativa' is violated"
-- UPDATE Inventario SET cantidadDisponible = -1 WHERE idProducto = 7001 AND idAlmacen = 7001;

-- 6.6 Consulta de revision tras cada prueba
SELECT i.idProducto, p.nombre, i.cantidadDisponible, i.stockMinimo,
       CASE WHEN i.cantidadDisponible = 0 THEN 'AGOTADO'
            WHEN i.cantidadDisponible <= i.stockMinimo THEN 'STOCK BAJO'
            ELSE 'OK' END AS estado
FROM Inventario i
JOIN Producto p ON p.idProducto = i.idProducto
WHERE i.idAlmacen = 7001
ORDER BY i.idProducto;

-- 6.7 Deteccion de inconsistencias en toda la base (debe devolver 0 filas)
SELECT idInventario, idProducto, idAlmacen, cantidadDisponible, stockMinimo
FROM Inventario
WHERE cantidadDisponible < 0 OR stockMinimo < 0;

-- ---------------------------------------------------------------------
-- 7. COMO RESTAURAR LAS CANTIDADES AL BASELINE
--    (opcion A: sin recrear nada; opcion B: volver a ejecutar este script completo)
-- ---------------------------------------------------------------------
-- Opcion A:
-- UPDATE Inventario SET cantidadDisponible = 15 WHERE idProducto = 7001 AND idAlmacen = 7001;
-- UPDATE Inventario SET cantidadDisponible =  1 WHERE idProducto = 7002 AND idAlmacen = 7001;
-- UPDATE Inventario SET cantidadDisponible =  0 WHERE idProducto = 7003 AND idAlmacen = 7001;

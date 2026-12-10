-- =====================================================================
-- [HU-08] Preparar productos de prueba para el carrito (#112)
-- Base de datos: e_commercePacific
-- Producto activo con stock limitado, uno agotado y uno inactivo.
-- IDs de prueba en el rango 8001+ (re-ejecutable: limpia y recrea).
-- =====================================================================

USE e_commercePacific;

-- ---------------------------------------------------------------------
-- 0. CAMBIO DE MODELO NECESARIO: columna "activo" en Producto
--    (el esquema original no tiene forma de marcar un producto inactivo).
--    Solo se agrega si no existe.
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

-- ---------------------------------------------------------------------
-- 1. LIMPIEZA
-- ---------------------------------------------------------------------
DELETE FROM DetalleCarrito WHERE idCarritoCompra = 8001;
DELETE FROM CarritoCompra  WHERE idCarritoCompra = 8001;
DELETE FROM Inventario     WHERE idProducto IN (8001, 8002, 8003);
DELETE FROM Producto       WHERE idProducto IN (8001, 8002, 8003);
DELETE FROM Almacenes      WHERE idAlmacen = 8001;
DELETE FROM Cliente        WHERE idCliente = 8001;
DELETE FROM Categorias     WHERE idCategoria = 8001;

-- ---------------------------------------------------------------------
-- 2. DATOS DE PRUEBA
-- ---------------------------------------------------------------------
INSERT INTO Categorias (idCategoria, nombre, descripcion)
VALUES (8001, 'Pruebas HU-08', 'Categoria solo para pruebas del carrito');

INSERT INTO Almacenes (idAlmacen, nombre, codigo, ciudad, pais, capacidad, idEstadoAlmacen)
VALUES (8001, 'Almacen Pruebas HU-08', 'ALM-HU08', 'Guayaquil', 'Ecuador', 1000, 1);

INSERT INTO Cliente (idCliente, nombre, apellido, ciudad, contrasena, correoElectronico, codigoPostal)
VALUES (8001, 'Cliente', 'Prueba HU08', 'Guayaquil', 'hash_de_prueba', 'hu08.cliente@test.com', '090101');

INSERT INTO Producto (idProducto, imagenUrl, precio, nombre, descripcion, marca, idCategoria, activo) VALUES
(8001, NULL,  25.00, 'Camiseta Pacific HU08', 'ACTIVO con stock limitado', 'Pacific', 8001, 1),
(8002, NULL,  40.00, 'Gorra Pacific HU08',    'AGOTADO (stock 0)',         'Pacific', 8001, 1),
(8003, NULL, 100.00, 'Mochila Pacific HU08',  'INACTIVO (con stock 10)',   'Pacific', 8001, 0);

INSERT INTO Inventario (idProducto, idAlmacen, ubicacionAlmacen, cantidadDisponible, stockMinimo) VALUES
(8001, 8001, 'B-01',  3, 1),
(8002, 8001, 'B-02',  0, 1),
(8003, 8001, 'B-03', 10, 1);

-- Carrito activo vacio para probar
INSERT INTO CarritoCompra (idCarritoCompra, idCliente, idEstadoCarritoCompra)
VALUES (8001, 8001, 1);

-- ---------------------------------------------------------------------
-- 3. DOCUMENTACION DE VALORES INICIALES (entorno de pruebas)
-- ---------------------------------------------------------------------
-- Cliente de prueba : idCliente 8001 (hu08.cliente@test.com)
-- Carrito de prueba : idCarritoCompra 8001 (activo, vacio)
-- Almacen           : idAlmacen 8001
--
-- | idProducto | Nombre                | Precio | Stock | activo | Caso               | Resultado esperado al agregar     |
-- |------------|-----------------------|--------|-------|--------|--------------------|-----------------------------------|
-- | 8001       | Camiseta Pacific HU08 |  25.00 |   3   |   1    | Activo, stock limit| Permite hasta 3; rechaza 4 o mas  |
-- | 8002       | Gorra Pacific HU08    |  40.00 |   0   |   1    | Agotado            | Rechaza (sin existencias)         |
-- | 8003       | Mochila Pacific HU08  | 100.00 |  10   |   0    | Inactivo           | Rechaza (producto no disponible)  |

-- ---------------------------------------------------------------------
-- 4. VERIFICACION: agregar al carrito NO cambia las existencias
-- ---------------------------------------------------------------------
-- 4.1 Foto del inventario ANTES
DROP TEMPORARY TABLE IF EXISTS inv_antes;
CREATE TEMPORARY TABLE inv_antes AS
SELECT idProducto, cantidadDisponible FROM Inventario
WHERE idAlmacen = 8001 AND idProducto IN (8001, 8002, 8003);

-- 4.2 Agregar al carrito (simula la accion; 2 camisetas, valido porque stock = 3)
INSERT INTO DetalleCarrito (idCarritoCompra, idProducto, cantidad) VALUES (8001, 8001, 2);

-- 4.3 Comparar ANTES vs DESPUES (diferencia debe ser 0 en todas las filas)
SELECT a.idProducto,
       a.cantidadDisponible AS stock_antes,
       i.cantidadDisponible AS stock_despues,
       CASE WHEN a.cantidadDisponible = i.cantidadDisponible
            THEN 'OK (sin cambios)' ELSE 'ERROR: el stock cambio' END AS resultado
FROM inv_antes a
JOIN Inventario i ON i.idProducto = a.idProducto AND i.idAlmacen = 8001
ORDER BY a.idProducto;
-- Esperado: 8001 -> 3 / 3, 8002 -> 0 / 0, 8003 -> 10 / 10, todos "OK (sin cambios)"

-- 4.4 Contenido del carrito
SELECT dc.idProducto, p.nombre, dc.cantidad, p.precio, (p.precio * dc.cantidad) AS subtotalLinea
FROM DetalleCarrito dc JOIN Producto p ON p.idProducto = dc.idProducto
WHERE dc.idCarritoCompra = 8001;

-- 4.5 Consulta util para la aplicacion: productos que SI se pueden agregar
--     (activos y con stock > 0). Esperado: solo 8001.
SELECT p.idProducto, p.nombre, i.cantidadDisponible
FROM Producto p
JOIN Inventario i ON i.idProducto = p.idProducto
WHERE p.idProducto IN (8001, 8002, 8003)
  AND p.activo = 1 AND i.cantidadDisponible > 0;

-- ---------------------------------------------------------------------
-- 5. REINICIO del carrito entre pruebas
-- ---------------------------------------------------------------------
-- DELETE FROM DetalleCarrito WHERE idCarritoCompra = 8001;

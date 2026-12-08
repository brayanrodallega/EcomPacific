-- =====================================================================
-- [HU-06] Preparar datos de prueba de visibilidad (#106)
-- Base de datos: e_commercePacific  (usar una BASE DE PRUEBAS)
-- Un producto activo y otro inactivo, mas un pedido de prueba que conserva
-- la referencia al producto desactivado.
-- Todo el script opera SOLO sobre IDs 6001+ (no toca datos reales).
-- Re-ejecutable: limpia y recrea unicamente sus propios datos.
-- =====================================================================

USE e_commercePacific;

-- ---------------------------------------------------------------------
-- 0. Columna "activo" en Producto (misma que en HU-08; solo se crea si falta)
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
-- 1. LIMPIEZA (solo IDs de prueba, en orden inverso a las dependencias)
-- ---------------------------------------------------------------------
DELETE FROM DetallePedido WHERE idPedido = 6001;
DELETE FROM Pedido        WHERE idPedido = 6001;
DELETE FROM Inventario    WHERE idProducto IN (6001, 6002);
DELETE FROM Producto      WHERE idProducto IN (6001, 6002);
DELETE FROM Almacenes     WHERE idAlmacen = 6001;
DELETE FROM Cliente       WHERE idCliente = 6001;
DELETE FROM Categorias    WHERE idCategoria = 6001;

-- ---------------------------------------------------------------------
-- 2. DATOS DE PRUEBA
-- ---------------------------------------------------------------------
INSERT INTO Categorias (idCategoria, nombre, descripcion)
VALUES (6001, 'Pruebas HU-06', 'Categoria solo para pruebas de visibilidad');

INSERT INTO Almacenes (idAlmacen, nombre, codigo, ciudad, pais, capacidad, idEstadoAlmacen)
VALUES (6001, 'Almacen Pruebas HU-06', 'ALM-HU06', 'Guayaquil', 'Ecuador', 1000, 1);

INSERT INTO Cliente (idCliente, nombre, apellido, ciudad, contrasena, correoElectronico, codigoPostal)
VALUES (6001, 'Cliente', 'Prueba HU06', 'Guayaquil', 'hash_de_prueba', 'hu06.cliente@test.com', '090101');

INSERT INTO Producto (idProducto, imagenUrl, precio, nombre, descripcion, marca, idCategoria, activo) VALUES
(6001, NULL, 30.00, 'Camiseta Pacific HU06', 'Producto ACTIVO (visible)',    'Pacific', 6001, 1),
(6002, NULL, 60.00, 'Chaqueta Pacific HU06', 'Producto INACTIVO (oculto)',   'Pacific', 6001, 0);

-- Ambos con stock: la visibilidad es independiente de las existencias
INSERT INTO Inventario (idProducto, idAlmacen, ubicacionAlmacen, cantidadDisponible, stockMinimo) VALUES
(6001, 6001, 'D-01', 10, 1),
(6002, 6001, 'D-02', 10, 1);

-- Pedido de prueba que incluye el producto que luego sera desactivado/inactivo
INSERT INTO Pedido (idPedido, idCliente, direccionEntrega, subtotal, impuesto, total, idEstadoPedido)
VALUES (6001, 6001, 'Direccion de prueba HU-06, Guayaquil', 150.00, 0.00, 150.00, 1);

INSERT INTO DetallePedido (idPedido, idProducto, cantidad, precioUnitario) VALUES
(6001, 6001, 1, 30.00),   -- 30.00
(6001, 6002, 2, 60.00);   -- 120.00  (producto inactivo)

-- ---------------------------------------------------------------------
-- 3. DOCUMENTACION: IDs Y ESTADO INICIAL
-- ---------------------------------------------------------------------
-- | idProducto | Nombre                | Precio | Stock | activo | Visibilidad |
-- |------------|-----------------------|--------|-------|--------|-------------|
-- | 6001       | Camiseta Pacific HU06 | 30.00  |  10   |   1    | Visible     |
-- | 6002       | Chaqueta Pacific HU06 | 60.00  |  10   |   0    | Oculto      |
--
-- Otros IDs: cliente 6001 (hu06.cliente@test.com), almacen 6001, categoria 6001,
--            pedido 6001 (subtotal 150.00 = 1 x 30.00 + 2 x 60.00).

-- ---------------------------------------------------------------------
-- 4. VERIFICACIONES
-- ---------------------------------------------------------------------
-- 4.1 Catalogo visible para el cliente: debe devolver SOLO 6001
SELECT idProducto, nombre, precio
FROM Producto
WHERE idProducto IN (6001, 6002) AND activo = 1;

-- 4.2 Vista de administracion (muestra todos): debe devolver 6001 y 6002
SELECT idProducto, nombre, precio, activo
FROM Producto
WHERE idProducto IN (6001, 6002);

-- 4.3 El pedido conserva la referencia al producto inactivo (debe mostrar 2 filas,
--     incluida la Chaqueta con activo = 0, con su nombre y precio historico)
SELECT dp.idPedido, dp.idProducto, p.nombre, p.activo, dp.cantidad, dp.precioUnitario
FROM DetallePedido dp
JOIN Producto p ON p.idProducto = dp.idProducto
WHERE dp.idPedido = 6001;

-- 4.4 Por que se DESACTIVA en lugar de ELIMINAR: borrar un producto con pedidos
--     falla por la llave foranea de DetallePedido (y borrarlo destruiria el historial).
--     Esperado: error de integridad referencial.
-- DELETE FROM Producto WHERE idProducto = 6002;

-- 4.5 Alternar visibilidad (prueba de activar / desactivar)
-- UPDATE Producto SET activo = 1 WHERE idProducto = 6002;  -- activar
-- UPDATE Producto SET activo = 0 WHERE idProducto = 6002;  -- desactivar
-- Tras cualquiera de los cambios el pedido 6001 debe seguir intacto (repetir 4.3).

-- ---------------------------------------------------------------------
-- 5. COMO RESTAURAR EL ESTADO INICIAL
--    (opcion A: solo visibilidad; opcion B: volver a ejecutar todo el script)
-- ---------------------------------------------------------------------
-- Opcion A:
-- UPDATE Producto SET activo = 1 WHERE idProducto = 6001;
-- UPDATE Producto SET activo = 0 WHERE idProducto = 6002;

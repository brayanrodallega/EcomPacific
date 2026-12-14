-- #144 | Datos y consulta para transiciones. Tras 00 y la migración 20261210000000-estados-pedido.js del #160.
-- MySQL 8. Solo en una base local desechable con las migraciones vigentes.
-- En la misma sesión: USE ecopacific_qa; SET @ECO_QA_LOCAL = 1;
SET @eco_qa_ok = COALESCE(@ECO_QA_LOCAL,0)=1 AND COALESCE(REGEXP_LIKE(DATABASE(),'^ecopacific_qa(_[a-z0-9]+)*$','c'),0);
SELECT IF(@eco_qa_ok,'QA local habilitado','OMITIDO: selecciona una base QA local y autoriza esta sesión') AS entorno;

SET @eco_pid=(SELECT MIN(idProducto) FROM producto WHERE nombre='[QA-DB] Teclado Oficina' AND @eco_qa_ok);
SET @eco_ok_pedido=@eco_qa_ok AND @eco_pid IS NOT NULL;
SET @eco_normalizado=(SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='pedido' AND COLUMN_NAME='idEstadoPedido');

-- SET @ECO_QA_CANCELACION=1; crea un pedido pendiente por una unidad, solo en una base local de pruebas.
-- Cancela ese ID desde la API como ADMIN, repite y vuelve a consultar con la opción en 0.
SET @eco_144='a9400000-0000-4000-8000-000000000144';
START TRANSACTION;
-- Solo reserva una vez. Se bloquea la fila de inventario que se usará.
SELECT i.idInventario,i.cantidadDisponible FROM inventario i WHERE @eco_ok_pedido AND i.idProducto=@eco_pid AND i.idAlmacen=1 FOR UPDATE;
SET @eco_seed=@eco_ok_pedido AND COALESCE(@ECO_QA_CANCELACION,0)=1
 AND EXISTS(SELECT 1 FROM inventario WHERE idProducto=@eco_pid AND idAlmacen=1 AND cantidadDisponible>0)
 AND NOT EXISTS(SELECT 1 FROM pedido WHERE BINARY codigoSolicitud=BINARY @eco_144);
INSERT INTO pedido (codigoSolicitud,nombreComprador,telefonoComprador,total,idEstadoPedido,fechaPedido,fechaActualizacion)
SELECT @eco_144,'QA 144','3000000000',p.precio,e.idEstadoPedido,NOW(),NOW()
FROM producto p JOIN estado_pedido e ON e.nombre='pendiente' WHERE @eco_seed AND p.idProducto=@eco_pid;
SET @eco_creado=(ROW_COUNT()=1);
INSERT INTO detalle_pedido (idPedido,idProducto,nombreProducto,precioUnitario,cantidad,subtotal)
SELECT ped.idPedido,p.idProducto,p.nombre,p.precio,1,p.precio FROM pedido ped JOIN producto p ON p.idProducto=@eco_pid
WHERE @eco_creado AND BINARY ped.codigoSolicitud=BINARY @eco_144;
INSERT INTO historial_estado_pedido (idPedido,idEstadoAnterior,idEstadoNuevo,idUsuario,fechaCambio)
SELECT idPedido,NULL,idEstadoPedido,NULL,NOW() FROM pedido WHERE @eco_creado AND BINARY codigoSolicitud=BINARY @eco_144;
UPDATE inventario SET cantidadDisponible=cantidadDisponible-1
WHERE @eco_creado AND idProducto=@eco_pid AND idAlmacen=1 AND cantidadDisponible>0;
COMMIT;
SET @ECO_QA_CANCELACION=0;
SELECT p.idPedido,e.nombre AS estado,d.idProducto,i.cantidadDisponible FROM pedido p
JOIN estado_pedido e ON e.idEstadoPedido=p.idEstadoPedido JOIN detalle_pedido d ON d.idPedido=p.idPedido
JOIN inventario i ON i.idProducto=d.idProducto AND i.idAlmacen=1 WHERE @eco_qa_ok AND BINARY p.codigoSolicitud=BINARY @eco_144;
SELECT h.idPedido,h.fechaCambio,ea.nombre AS anterior,en.nombre AS nuevo,h.idUsuario AS administrador FROM historial_estado_pedido h
JOIN pedido p ON h.idPedido=p.idPedido LEFT JOIN estado_pedido ea ON ea.idEstadoPedido=h.idEstadoAnterior
JOIN estado_pedido en ON en.idEstadoPedido=h.idEstadoNuevo WHERE @eco_qa_ok AND BINARY p.codigoSolicitud=BINARY @eco_144 ORDER BY h.fechaCambio,h.idHistorial;

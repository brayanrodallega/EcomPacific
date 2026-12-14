-- #139 | Datos de consulta administrativa. Tras 00; captura el escenario vacío en base nueva antes de sembrar.
-- MySQL 8. Solo en una base local desechable con las migraciones vigentes.
-- En la misma sesión: USE ecopacific_qa; SET @ECO_QA_LOCAL = 1;
SET @eco_qa_ok = COALESCE(@ECO_QA_LOCAL,0)=1 AND COALESCE(REGEXP_LIKE(DATABASE(),'^ecopacific_qa(_[a-z0-9]+)*$','c'),0);
SELECT IF(@eco_qa_ok,'QA local habilitado','OMITIDO: selecciona una base QA local y autoriza esta sesión') AS entorno;

SET @eco_pid=(SELECT MIN(idProducto) FROM producto WHERE nombre='[QA-DB] Teclado Oficina' AND @eco_qa_ok);
SET @eco_ok_pedido=@eco_qa_ok AND @eco_pid IS NOT NULL;
SET @eco_normalizado=(SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='pedido' AND COLUMN_NAME='idEstadoPedido');

SELECT COUNT(*) AS pedidos_antes FROM pedido WHERE @eco_qa_ok;
-- Por defecto solo consulta. Para preparar los dos pedidos: SET @ECO_QA_PEDIDOS=1;
SET @eco_seed=@eco_ok_pedido AND COALESCE(@ECO_QA_PEDIDOS,0)=1;
SET @eco_139a='a9a00000-0000-4000-8000-000000000139';
SET @eco_139b='a9b00000-0000-4000-8000-000000000139';
SET @eco_stmt=IF(@eco_normalizado=1,
'INSERT INTO pedido (codigoSolicitud,nombreComprador,telefonoComprador,total,idEstadoPedido,fechaPedido,fechaActualizacion)
 SELECT s.codigo,s.comprador,''3000000000'',s.precio,e.idEstadoPedido,s.fecha,s.fecha FROM
 (SELECT @eco_139a AS codigo,''QA 139 anterior'' AS comprador,28000 AS precio,''pendiente'' AS estado,''2026-12-01 10:00:00'' AS fecha
 UNION ALL SELECT @eco_139b,''QA 139 reciente'',29000,''confirmado'',''2026-12-02 10:00:00'') s
 JOIN estado_pedido e ON BINARY e.nombre=BINARY s.estado
 WHERE @eco_seed AND NOT EXISTS(SELECT 1 FROM pedido p WHERE BINARY p.codigoSolicitud=BINARY s.codigo)',
'INSERT INTO pedido (codigoSolicitud,nombreComprador,telefonoComprador,total,estado,fechaPedido,fechaActualizacion)
 SELECT s.codigo,s.comprador,''3000000000'',s.precio,s.estado,s.fecha,s.fecha FROM
 (SELECT @eco_139a AS codigo,''QA 139 anterior'' AS comprador,28000 AS precio,''pendiente'' AS estado,''2026-12-01 10:00:00'' AS fecha
 UNION ALL SELECT @eco_139b,''QA 139 reciente'',29000,''confirmado'',''2026-12-02 10:00:00'') s
 WHERE @eco_seed AND NOT EXISTS(SELECT 1 FROM pedido p WHERE BINARY p.codigoSolicitud=BINARY s.codigo)');
START TRANSACTION;
PREPARE eco FROM @eco_stmt; EXECUTE eco; DEALLOCATE PREPARE eco;
INSERT INTO detalle_pedido (idPedido,idProducto,nombreProducto,precioUnitario,cantidad,subtotal)
SELECT p.idPedido,@eco_pid,'[QA-DB] Nombre histórico',p.total,1,p.total
FROM pedido p WHERE @eco_seed AND BINARY p.codigoSolicitud IN (BINARY @eco_139a,BINARY @eco_139b)
AND NOT EXISTS(SELECT 1 FROM detalle_pedido dp WHERE dp.idPedido=p.idPedido);
COMMIT;
SET @ECO_QA_PEDIDOS=0;
SET @eco_stmt=IF(@eco_normalizado=1,
'SELECT p.idPedido,p.fechaPedido,e.nombre AS estado,d.nombreProducto,d.precioUnitario,d.cantidad FROM pedido p JOIN estado_pedido e ON e.idEstadoPedido=p.idEstadoPedido JOIN detalle_pedido d ON d.idPedido=p.idPedido WHERE @eco_qa_ok AND BINARY p.codigoSolicitud IN (BINARY @eco_139a,BINARY @eco_139b) ORDER BY p.fechaPedido DESC,p.idPedido DESC',
'SELECT p.idPedido,p.fechaPedido,p.estado,d.nombreProducto,d.precioUnitario,d.cantidad FROM pedido p JOIN detalle_pedido d ON d.idPedido=p.idPedido WHERE @eco_qa_ok AND BINARY p.codigoSolicitud IN (BINARY @eco_139a,BINARY @eco_139b) ORDER BY p.fechaPedido DESC,p.idPedido DESC');
PREPARE eco FROM @eco_stmt; EXECUTE eco; DEALLOCATE PREPARE eco;

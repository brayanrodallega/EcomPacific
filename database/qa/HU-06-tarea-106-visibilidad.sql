-- #106 | Antes y después de desactivar y reactivar desde la API. Ejecutar 00 primero.
-- MySQL 8. Solo en una base local desechable con las migraciones vigentes.
-- En la misma sesión: USE ecopacific_qa; SET @ECO_QA_LOCAL = 1;
SET @eco_qa_ok = COALESCE(@ECO_QA_LOCAL,0)=1 AND COALESCE(REGEXP_LIKE(DATABASE(),'^ecopacific_qa(_[a-z0-9]+)*$','c'),0);
SELECT IF(@eco_qa_ok,'QA local habilitado','OMITIDO: selecciona una base QA local y autoriza esta sesión') AS entorno;

SELECT p.idProducto,p.nombre,p.descripcion,p.imagenUrl,p.precio,c.id AS idCategoria,c.nombre AS categoria,p.activo,i.idAlmacen,i.cantidadDisponible
FROM producto p JOIN categorias c ON c.id=p.idCategoria LEFT JOIN inventario i ON i.idProducto=p.idProducto
WHERE @eco_qa_ok AND p.nombre IN ('[QA-DB] Teclado Oficina','[QA-DB] Teclado Gaming','[QA-DB] Teclado Inactivo')
ORDER BY p.idProducto,i.idInventario;

SET @eco_tiene_pedidos=(SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='detalle_pedido');
SET @eco_stmt=IF(@eco_qa_ok AND @eco_tiene_pedidos=1,
 'SELECT d.idPedido,d.idProducto,p.activo FROM detalle_pedido d JOIN producto p ON p.idProducto=d.idProducto WHERE p.nombre IN (''[QA-DB] Teclado Oficina'',''[QA-DB] Teclado Inactivo'') ORDER BY d.idPedido',
 'SELECT ''Sin comprobación de pedido en esta ejecución'' AS referencia');
PREPARE eco FROM @eco_stmt; EXECUTE eco; DEALLOCATE PREPARE eco;

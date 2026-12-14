-- #133 | Datos para última unidad y rechazo por falta de stock. Usar tras 00 y las migraciones de #158.
-- MySQL 8. Solo en una base local desechable con las migraciones vigentes.
-- En la misma sesión: USE ecopacific_qa; SET @ECO_QA_LOCAL = 1;
SET @eco_qa_ok = COALESCE(@ECO_QA_LOCAL,0)=1 AND COALESCE(REGEXP_LIKE(DATABASE(),'^ecopacific_qa(_[a-z0-9]+)*$','c'),0);
SELECT IF(@eco_qa_ok,'QA local habilitado','OMITIDO: selecciona una base QA local y autoriza esta sesión') AS entorno;

-- Migraciones vigentes: 20261209000000-create-pedidos.js y 20261211000000-detalle-pedido-producto-restrict.js.
-- Teclado Oficina queda con una unidad y Teclado Gaming con cero. Para probar el fallo, envía un pedido con ambos.
UPDATE inventario i JOIN producto p ON p.idProducto=i.idProducto
SET i.cantidadDisponible=IF(p.nombre='[QA-DB] Teclado Oficina',1,0)
WHERE @eco_qa_ok AND i.idAlmacen=1 AND p.nombre IN ('[QA-DB] Teclado Oficina','[QA-DB] Teclado Gaming');
SELECT TABLE_NAME,COLUMN_NAME,NON_UNIQUE FROM information_schema.STATISTICS
WHERE @eco_qa_ok AND TABLE_SCHEMA=DATABASE() AND TABLE_NAME='pedido' AND COLUMN_NAME='codigoSolicitud';
SELECT TABLE_NAME,COLUMN_NAME,REFERENCED_TABLE_NAME,REFERENCED_COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE
WHERE @eco_qa_ok AND TABLE_SCHEMA=DATABASE() AND TABLE_NAME='detalle_pedido' AND REFERENCED_TABLE_NAME IN ('pedido','producto');

SELECT p.idProducto,p.nombre,p.descripcion,p.imagenUrl,p.precio,c.id AS idCategoria,c.nombre AS categoria,p.activo,i.idAlmacen,i.cantidadDisponible
FROM producto p JOIN categorias c ON c.id=p.idCategoria LEFT JOIN inventario i ON i.idProducto=p.idProducto
WHERE @eco_qa_ok AND p.nombre IN ('[QA-DB] Teclado Oficina','[QA-DB] Teclado Gaming','[QA-DB] Teclado Inactivo')
ORDER BY p.idProducto,i.idInventario;

-- #120 | Variaciones separadas para carrito. Ejecutar 00 y agregar dos unidades del Teclado Oficina.
-- MySQL 8. Solo en una base local desechable con las migraciones vigentes.
-- En la misma sesión: USE ecopacific_qa; SET @ECO_QA_LOCAL = 1;
SET @eco_qa_ok = COALESCE(@ECO_QA_LOCAL,0)=1 AND COALESCE(REGEXP_LIKE(DATABASE(),'^ecopacific_qa(_[a-z0-9]+)*$','c'),0);
SELECT IF(@eco_qa_ok,'QA local habilitado','OMITIDO: selecciona una base QA local y autoriza esta sesión') AS entorno;

-- En la misma sesión: SET @ECO_QA_CASO='precio'; repetir con 'stock', luego 'inactivo'. Capturar el carrito entre cada paso.
-- 'restaurar' repone los datos iniciales; sin caso, solo se lee. Ninguna operación toca el carrito del navegador.
START TRANSACTION;
UPDATE producto p SET p.precio=CASE @ECO_QA_CASO WHEN 'precio' THEN 35000 ELSE 30000 END
WHERE @eco_qa_ok AND p.nombre='[QA-DB] Teclado Oficina' AND @ECO_QA_CASO IN ('precio','restaurar');
UPDATE inventario i JOIN producto p ON p.idProducto=i.idProducto
SET i.cantidadDisponible=IF(@ECO_QA_CASO='stock',1,2)
WHERE @eco_qa_ok AND p.nombre='[QA-DB] Teclado Oficina' AND i.idAlmacen=1 AND @ECO_QA_CASO IN ('stock','restaurar');
UPDATE producto p SET p.activo=IF(@ECO_QA_CASO='inactivo',0,1)
WHERE @eco_qa_ok AND p.nombre='[QA-DB] Teclado Oficina' AND @ECO_QA_CASO IN ('inactivo','restaurar');
COMMIT;
SET @ECO_QA_CASO=NULL;
SELECT 30000 AS precio_inicial,2 AS unidades_iniciales,60000 AS subtotal_inicial,35000 AS precio_nuevo,1 AS stock_reducido,35000 AS subtotal_con_una_unidad
WHERE @eco_qa_ok;

SELECT p.idProducto,p.nombre,p.descripcion,p.imagenUrl,p.precio,c.id AS idCategoria,c.nombre AS categoria,p.activo,i.idAlmacen,i.cantidadDisponible
FROM producto p JOIN categorias c ON c.id=p.idCategoria LEFT JOIN inventario i ON i.idProducto=p.idProducto
WHERE @eco_qa_ok AND p.nombre IN ('[QA-DB] Teclado Oficina','[QA-DB] Teclado Gaming','[QA-DB] Teclado Inactivo')
ORDER BY p.idProducto,i.idInventario;

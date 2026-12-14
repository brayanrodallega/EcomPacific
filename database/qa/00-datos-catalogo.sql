-- Datos comunes de catálogo, edición, visibilidad, inventario y carrito. Ejecutar una vez por base; repetir no pisa los valores.
-- MySQL 8. Solo en una base local desechable con las migraciones vigentes.
-- En la misma sesión: USE ecopacific_qa; SET @ECO_QA_LOCAL = 1;
SET @eco_qa_ok = COALESCE(@ECO_QA_LOCAL,0)=1 AND COALESCE(REGEXP_LIKE(DATABASE(),'^ecopacific_qa(_[a-z0-9]+)*$','c'),0);
SELECT IF(@eco_qa_ok,'QA local habilitado','OMITIDO: selecciona una base QA local y autoriza esta sesión') AS entorno;

START TRANSACTION;
INSERT INTO categorias (nombre,descripcion,creado_en,actualizado_en)
SELECT s.nombre,'Categoría ficticia de QA',NOW(),NOW()
FROM (SELECT '[QA-DB] Oficina' AS nombre UNION ALL SELECT '[QA-DB] Gaming') s
WHERE @eco_qa_ok AND NOT EXISTS(SELECT 1 FROM categorias c WHERE BINARY c.nombre=BINARY s.nombre);
INSERT INTO producto (nombre,descripcion,precio,imagenUrl,idCategoria,activo)
SELECT s.nombre,'Producto ficticio de QA',s.precio,'https://example.com/ecopacific-qa.png',c.id,s.activo
FROM (SELECT '[QA-DB] Teclado Oficina' AS nombre,'[QA-DB] Oficina' AS categoria,30000 AS precio,1 AS activo
UNION ALL SELECT '[QA-DB] Teclado Gaming','[QA-DB] Gaming',50000,1
UNION ALL SELECT '[QA-DB] Teclado Inactivo','[QA-DB] Gaming',40000,0) s
JOIN categorias c ON BINARY c.nombre=BINARY s.categoria
WHERE @eco_qa_ok AND NOT EXISTS(SELECT 1 FROM producto p WHERE BINARY p.nombre=BINARY s.nombre);
INSERT INTO inventario (idProducto,idAlmacen,cantidadDisponible,stockMinimo)
SELECT p.idProducto,1,CASE p.nombre WHEN '[QA-DB] Teclado Oficina' THEN 2 WHEN '[QA-DB] Teclado Gaming' THEN 0 ELSE 5 END,0
FROM producto p
WHERE @eco_qa_ok AND p.nombre IN ('[QA-DB] Teclado Oficina','[QA-DB] Teclado Gaming','[QA-DB] Teclado Inactivo')
AND NOT EXISTS(SELECT 1 FROM inventario i WHERE i.idProducto=p.idProducto);
COMMIT;

SELECT p.idProducto,p.nombre,p.descripcion,p.imagenUrl,p.precio,c.id AS idCategoria,c.nombre AS categoria,p.activo,i.idAlmacen,i.cantidadDisponible
FROM producto p JOIN categorias c ON c.id=p.idCategoria LEFT JOIN inventario i ON i.idProducto=p.idProducto
WHERE @eco_qa_ok AND p.nombre IN ('[QA-DB] Teclado Oficina','[QA-DB] Teclado Gaming','[QA-DB] Teclado Inactivo')
ORDER BY p.idProducto,i.idInventario;

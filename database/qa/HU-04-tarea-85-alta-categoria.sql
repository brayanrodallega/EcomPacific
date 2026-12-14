-- #85 | Modelo y categoría reutilizable; ejecutar antes y después de crear el producto desde la API local.
-- MySQL 8. Solo en una base local desechable con las migraciones vigentes.
-- En la misma sesión: USE ecopacific_qa; SET @ECO_QA_LOCAL = 1;
SET @eco_qa_ok = COALESCE(@ECO_QA_LOCAL,0)=1 AND COALESCE(REGEXP_LIKE(DATABASE(),'^ecopacific_qa(_[a-z0-9]+)*$','c'),0);
SELECT IF(@eco_qa_ok,'QA local habilitado','OMITIDO: selecciona una base QA local y autoriza esta sesión') AS entorno;

INSERT INTO categorias (nombre,descripcion,creado_en,actualizado_en)
SELECT '[QA-DB] Oficina','Categoría ficticia de QA',NOW(),NOW()
WHERE @eco_qa_ok AND NOT EXISTS(SELECT 1 FROM categorias c WHERE c.nombre='[QA-DB] Oficina');
SELECT id,nombre FROM categorias WHERE @eco_qa_ok AND nombre='[QA-DB] Oficina';
SELECT TABLE_NAME,COLUMN_NAME,COLUMN_TYPE,IS_NULLABLE
FROM information_schema.COLUMNS WHERE @eco_qa_ok AND TABLE_SCHEMA=DATABASE() AND
 ((TABLE_NAME='producto' AND COLUMN_NAME IN ('nombre','descripcion','idCategoria','imagenUrl','precio','activo'))
 OR (TABLE_NAME='inventario' AND COLUMN_NAME='cantidadDisponible'));
SELECT TABLE_NAME,COLUMN_NAME,REFERENCED_TABLE_NAME,REFERENCED_COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE
WHERE @eco_qa_ok AND TABLE_SCHEMA=DATABASE() AND TABLE_NAME='producto' AND COLUMN_NAME='idCategoria' AND REFERENCED_TABLE_NAME='categorias';
-- Para la prueba, nombra el producto [QA-DB] Alta formulario y elige la categoría mostrada arriba.
SELECT p.idProducto,p.nombre,p.descripcion,c.nombre AS categoria,p.imagenUrl,p.precio,i.cantidadDisponible,p.activo
FROM producto p JOIN categorias c ON p.idCategoria=c.id LEFT JOIN inventario i ON i.idProducto=p.idProducto
WHERE @eco_qa_ok AND p.nombre='[QA-DB] Alta formulario';

-- #108 | Existencias positivas y cero. Validar que PATCH /api/productos/{id}/existencias rechace valores negativos.
-- MySQL 8. Solo en una base local desechable con las migraciones vigentes.
-- En la misma sesión: USE ecopacific_qa; SET @ECO_QA_LOCAL = 1;
SET @eco_qa_ok = COALESCE(@ECO_QA_LOCAL,0)=1 AND COALESCE(REGEXP_LIKE(DATABASE(),'^ecopacific_qa(_[a-z0-9]+)*$','c'),0);
SELECT IF(@eco_qa_ok,'QA local habilitado','OMITIDO: selecciona una base QA local y autoriza esta sesión') AS entorno;

-- Restauración opcional de existencias ficticias: SET @ECO_QA_RESTAURAR=1;
UPDATE inventario i JOIN producto p ON p.idProducto=i.idProducto
SET i.cantidadDisponible=CASE p.nombre WHEN '[QA-DB] Teclado Oficina' THEN 2 WHEN '[QA-DB] Teclado Gaming' THEN 0 ELSE 5 END
WHERE @eco_qa_ok AND COALESCE(@ECO_QA_RESTAURAR,0)=1 AND i.idAlmacen=1
AND p.nombre IN ('[QA-DB] Teclado Oficina','[QA-DB] Teclado Gaming','[QA-DB] Teclado Inactivo');
SET @ECO_QA_RESTAURAR=0;

SELECT p.idProducto,p.nombre,p.descripcion,p.imagenUrl,p.precio,c.id AS idCategoria,c.nombre AS categoria,p.activo,i.idAlmacen,i.cantidadDisponible
FROM producto p JOIN categorias c ON c.id=p.idCategoria LEFT JOIN inventario i ON i.idProducto=p.idProducto
WHERE @eco_qa_ok AND p.nombre IN ('[QA-DB] Teclado Oficina','[QA-DB] Teclado Gaming','[QA-DB] Teclado Inactivo')
ORDER BY p.idProducto,i.idInventario;

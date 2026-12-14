-- #89 | Captura de edición por ID. Ejecutar 00 primero y capturar antes/después de usar la API.
-- MySQL 8. Solo en una base local desechable con las migraciones vigentes.
-- En la misma sesión: USE ecopacific_qa; SET @ECO_QA_LOCAL = 1;
SET @eco_qa_ok = COALESCE(@ECO_QA_LOCAL,0)=1 AND COALESCE(REGEXP_LIKE(DATABASE(),'^ecopacific_qa(_[a-z0-9]+)*$','c'),0);
SELECT IF(@eco_qa_ok,'QA local habilitado','OMITIDO: selecciona una base QA local y autoriza esta sesión') AS entorno;

-- Probar el cambio de [QA-DB] Oficina a [QA-DB] Gaming. Comparar el inactivo como control.
-- Solo si se requiere restablecer: SET @ECO_QA_RESTAURAR=1; después de ejecutarlo, queda restablecida la opción a 0.
UPDATE producto p JOIN categorias c ON c.nombre='[QA-DB] Oficina'
SET p.idCategoria=c.id,p.descripcion='Producto ficticio de QA',p.imagenUrl='https://example.com/ecopacific-qa.png',p.precio=30000,p.activo=1
WHERE @eco_qa_ok AND COALESCE(@ECO_QA_RESTAURAR,0)=1 AND p.nombre='[QA-DB] Teclado Oficina';
SET @ECO_QA_RESTAURAR=0;

SELECT p.idProducto,p.nombre,p.descripcion,p.imagenUrl,p.precio,c.id AS idCategoria,c.nombre AS categoria,p.activo,i.idAlmacen,i.cantidadDisponible
FROM producto p JOIN categorias c ON c.id=p.idCategoria LEFT JOIN inventario i ON i.idProducto=p.idProducto
WHERE @eco_qa_ok AND p.nombre IN ('[QA-DB] Teclado Oficina','[QA-DB] Teclado Gaming','[QA-DB] Teclado Inactivo')
ORDER BY p.idProducto,i.idInventario;

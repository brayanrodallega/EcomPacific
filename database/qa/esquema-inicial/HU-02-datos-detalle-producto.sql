-- =====================================================================
-- [HU-02] Completar los datos de prueba del detalle de producto
-- =====================================================================
-- OBJETIVO      : Reutilizar los productos de prueba de la HU-01 y completar la informacion
--                 necesaria para verificar la pantalla de detalle:
--                   1) los productos tienen descripcion y categoria;
--                   2) hay un producto activo con stock, uno activo agotado y uno inactivo;
--                   3) se indican los pasos para reproducir los datos.
-- BASE DE DATOS : e_commercePacific (esquema base ya creado). Usar una BASE DE
--                 PRUEBAS / LOCAL; nunca produccion.
-- REQUISITOS    : MySQL 8.0+.
-- DEPENDENCIAS  : HU-01-datos-catalogo.sql ejecutado antes (crea los 3 productos, la categoria y el
--                 inventario). Este script NO crea productos nuevos.
-- QUE MODIFICA  : Solo los 3 productos de la HU-01, y unicamente los campos que esten
--                 vacios (descripcion, marca, imagen, categoria). No pisa valores existentes.
-- RE-EJECUTABLE : Si (no duplica datos; solo rellena lo que falte).
-- COMO EJECUTAR : 1) mysql -u root -p < database/esquema/esquema-inicial.sql
--                 2) mysql -u root -p < database/qa/esquema-inicial/HU-01-datos-catalogo.sql
--                 3) mysql -u root -p < database/qa/esquema-inicial/HU-02-datos-detalle-producto.sql
-- RESTAURAR     : volver a cargar el esquema y HU-01 en una base limpia (el script de la
--                 HU-01 no es re-ejecutable por si solo, ver nota al final).
-- =====================================================================

USE e_commercePacific;

-- ---------------------------------------------------------------------
-- 1. LOCALIZAR LOS PRODUCTOS DE LA HU-01 (por nombre; si hay copias, el mas reciente)
-- ---------------------------------------------------------------------
SET @idActivoStock    = (SELECT MAX(idProducto) FROM Producto WHERE nombre = 'Producto activo con stock');
SET @idActivoSinStock = (SELECT MAX(idProducto) FROM Producto WHERE nombre = 'Producto activo sin stock');
SET @idInactivo       = (SELECT MAX(idProducto) FROM Producto WHERE nombre = 'Producto inactivo');

-- 1.1 Comprobacion: debe mostrar los 3 IDs (si alguno es NULL, falta ejecutar HU-01-datos-catalogo.sql)
SELECT @idActivoStock AS idActivoConStock, @idActivoSinStock AS idActivoAgotado, @idInactivo AS idInactivo;

-- Categoria usada por los productos de la HU-01 (para completar los que no tengan)
SET @idCategoria = (SELECT idCategoria FROM Categorias WHERE nombre = 'Categoría de prueba' ORDER BY idCategoria DESC LIMIT 1);

-- ---------------------------------------------------------------------
-- 2. COMPLETAR DATOS FALTANTES PARA EL DETALLE (solo si estan vacios)
--    La pantalla de detalle muestra: nombre, descripcion, marca, categoria, imagen,
--    precio y disponibilidad. Se rellena unicamente lo que falte.
-- ---------------------------------------------------------------------
UPDATE Producto
SET descripcion = COALESCE(NULLIF(TRIM(descripcion), ''), 'Descripcion de prueba para la pantalla de detalle'),
    marca       = COALESCE(NULLIF(TRIM(marca), ''), 'Pacific'),
    imagenUrl   = COALESCE(NULLIF(TRIM(imagenUrl), ''), 'https://placehold.co/600x600?text=Producto'),
    idCategoria = COALESCE(idCategoria, @idCategoria)
WHERE idProducto IN (@idActivoStock, @idActivoSinStock, @idInactivo);

-- ---------------------------------------------------------------------
-- 3. VERIFICACIONES
-- ---------------------------------------------------------------------
-- 3.1 Criterio 1: todos con descripcion y categoria. Debe devolver 0 filas.
SELECT idProducto, nombre
FROM Producto
WHERE idProducto IN (@idActivoStock, @idActivoSinStock, @idInactivo)
  AND (descripcion IS NULL OR TRIM(descripcion) = '' OR idCategoria IS NULL);

-- 3.2 Criterio 2: los tres casos. Esperado (valores de HU-01):
--     activo con stock = 25 | activo agotado = 0 | inactivo = 10 (inactivo con stock)
SELECT p.idProducto, p.nombre, c.nombre AS categoria, p.descripcion, p.marca,
       ep.nombre AS estado,
       COALESCE(SUM(i.cantidadDisponible), 0) AS stock,
       CASE WHEN ep.nombre = 'inactivo' THEN 'INACTIVO'
            WHEN COALESCE(SUM(i.cantidadDisponible), 0) = 0 THEN 'ACTIVO AGOTADO'
            ELSE 'ACTIVO CON STOCK' END AS caso
FROM Producto p
JOIN EstadoProducto ep ON ep.idEstadoProducto = p.idEstadoProducto
LEFT JOIN Categorias c ON c.idCategoria = p.idCategoria
LEFT JOIN Inventario i ON i.idProducto = p.idProducto
WHERE p.idProducto IN (@idActivoStock, @idActivoSinStock, @idInactivo)
GROUP BY p.idProducto, p.nombre, c.nombre, p.descripcion, p.marca, ep.nombre
ORDER BY p.idProducto;

-- 3.3 Productos que el publico puede consultar (estado activo): debe devolver 2 filas
--     (activo con stock y activo agotado).
SELECT p.idProducto, p.nombre
FROM Producto p
JOIN EstadoProducto ep ON ep.idEstadoProducto = p.idEstadoProducto
WHERE p.idProducto IN (@idActivoStock, @idActivoSinStock, @idInactivo)
  AND ep.nombre = 'activo';

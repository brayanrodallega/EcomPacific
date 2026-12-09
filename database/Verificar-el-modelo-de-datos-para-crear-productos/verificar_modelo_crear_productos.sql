-- =====================================================================
-- [HU-04] Verificar el modelo de datos para crear productos (#85) - PR #148
-- =====================================================================
-- OBJETIVO      : Verificar que el esquema de las migraciones admite los datos del formulario
--                 de alta (nombre, descripcion, categoria, URL de imagen, precio, existencias
--                 y estado de publicacion) y dejar una categoria de prueba reutilizable.
-- SOLO LOCAL    : Base MySQL local, vacia y desechable, creada con las migraciones actuales
--                 de sprint-4. No usar Railway, datos reales ni el SQL del modelo inicial.
-- QUE HACE      : * No cambia el esquema (la columna producto.activo ya la crea la migracion).
--                 * No borra ni actualiza nada. Solo inserta la categoria de prueba si no existe
--                   (sin IDs fijos) y NO toca categorias existentes.
--                 * NO crea el producto: se crea desde el formulario o la API local (seccion 3).
-- ESQUEMA       : Migraciones de sprint-4: <enlace o ruta a las migraciones>   <- completar
-- SUPUESTOS A CONFIRMAR con DESCRIBE (ajustar si los nombres difieren):
--                 categorias(id, nombre, descripcion)
--                 producto(id, nombre, descripcion, precio, imagenUrl, idCategoria, activo)
--                 inventario(idProducto, cantidadDisponible)
-- COMO EJECUTAR : mysql -u <usuario> -p <base_local> < HU-04_verificar_modelo_crear_productos.sql
-- REPETIR       : volver a crear la base desechable con las migraciones.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. VERIFICAR QUE EL ESQUEMA ADMITE LOS CAMPOS DEL FORMULARIO
--    Todas las filas deben decir OK.
-- ---------------------------------------------------------------------
SELECT e.campo, e.tabla, e.columna,
       IF(c.COLUMN_NAME IS NULL, 'FALTA', 'OK') AS resultado,
       c.COLUMN_TYPE AS tipo
FROM (
    SELECT 'nombre' AS campo, 'producto' AS tabla, 'nombre' AS columna
    UNION ALL SELECT 'descripcion',           'producto',   'descripcion'
    UNION ALL SELECT 'categoria',             'producto',   'idCategoria'
    UNION ALL SELECT 'URL de imagen',         'producto',   'imagenUrl'
    UNION ALL SELECT 'precio',                'producto',   'precio'
    UNION ALL SELECT 'estado de publicacion', 'producto',   'activo'
    UNION ALL SELECT 'existencias',           'inventario', 'cantidadDisponible'
) e
LEFT JOIN information_schema.COLUMNS c
       ON c.TABLE_SCHEMA = DATABASE()
      AND c.TABLE_NAME = e.tabla AND c.COLUMN_NAME = e.columna;

-- 1.1 La categoria del producto debe existir: producto.idCategoria -> categorias.id
--     (llave foranea). Esperado: 1 fila.
SELECT CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'producto' AND COLUMN_NAME = 'idCategoria'
  AND REFERENCED_TABLE_NAME = 'categorias' AND REFERENCED_COLUMN_NAME = 'id';

-- ---------------------------------------------------------------------
-- 2. CATEGORIA DE PRUEBA REUTILIZABLE (identificable por nombre; sin IDs fijos)
--    Solo se inserta si no existe; no modifica categorias existentes.
-- ---------------------------------------------------------------------
INSERT INTO categorias (nombre, descripcion)
SELECT 'Categoria de prueba HU-04 (reutilizable)',
       'Categoria creada para pruebas del alta de productos; no usar en datos reales'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM categorias WHERE nombre = 'Categoria de prueba HU-04 (reutilizable)');

-- Anotar el id generado (aparece en el PR). El equipo la elige por NOMBRE en el formulario.
SELECT id, nombre FROM categorias WHERE nombre = 'Categoria de prueba HU-04 (reutilizable)';

-- ---------------------------------------------------------------------
-- 3. CREAR EL PRODUCTO DESDE EL FORMULARIO O LA API LOCAL (no desde este SQL)
-- ---------------------------------------------------------------------
-- Con el backend apuntando a la base local, crear un producto con estos datos:
--   nombre       : Producto prueba HU-04
--   descripcion  : Producto creado desde el formulario/API local
--   categoria    : Categoria de prueba HU-04 (reutilizable)
--   URL imagen   : https://example.com/img/hu04.jpg
--   precio       : 19.99
--   existencias  : 12
--   publicado    : si (activo)
-- Prueba negativa (opcional): intentar crear un producto con una categoria inexistente;
-- el backend/la base deben rechazarlo.

-- ---------------------------------------------------------------------
-- 4. COMPROBAR QUE SE GUARDARON EL PRODUCTO Y SUS EXISTENCIAS (ejecutar tras el paso 3)
-- ---------------------------------------------------------------------
-- 4.1 Esperado: 1 fila con los 7 datos; existencias = 12 (NULL = no se guardo el inventario)
SELECT p.id, p.nombre, p.descripcion, c.nombre AS categoria, p.imagenUrl, p.precio,
       i.cantidadDisponible AS existencias, p.activo
FROM producto p
JOIN categorias c ON c.id = p.idCategoria
LEFT JOIN inventario i ON i.idProducto = p.id
WHERE p.nombre = 'Producto prueba HU-04';

-- ---------------------------------------------------------------------
-- 5. DOCUMENTAR EN EL PR
-- ---------------------------------------------------------------------
--  * Enlace al esquema/migraciones y a este script.
--  * Categoria reutilizable: 'Categoria de prueba HU-04 (reutilizable)' (id: <anotar>).
--  * Resultado de la seccion 1 (todo OK), de 1.1 (1 fila) y de 4.1 (producto + existencias).

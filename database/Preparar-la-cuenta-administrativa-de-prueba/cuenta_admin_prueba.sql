-- =====================================================================
-- [HU-03] Preparar la cuenta administrativa de prueba (#81)
-- Base de datos: e_commercePacific  (usar una BASE DE PRUEBAS / LOCAL)
--
-- SEGURIDAD: este script NO contiene contrasenas ni hashes reales.
-- Los hashes se inyectan en tiempo de ejecucion mediante las variables de sesion
-- @admin_hash y @cliente_hash, definidas en un archivo LOCAL que NO se sube al
-- repositorio (ver seccion 5). Si faltan, el INSERT falla (contrasena es NOT NULL).
-- =====================================================================

USE e_commercePacific;

-- ---------------------------------------------------------------------
-- 1. MODELO: identificar a un administrador
--    El esquema original (tabla Cliente) no tiene rol. Se agrega la columna "rol"
--    (solo si falta): 'cliente' por defecto, 'administrador' para el panel.
-- ---------------------------------------------------------------------
SET @existe := (SELECT COUNT(*) FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = 'e_commercePacific'
                  AND TABLE_NAME = 'Cliente' AND COLUMN_NAME = 'rol');
SET @ddl := IF(@existe = 0,
    'ALTER TABLE Cliente ADD COLUMN rol ENUM(''cliente'',''administrador'') NOT NULL DEFAULT ''cliente''',
    'SELECT ''columna rol ya existe''');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Ya existente en el esquema:
--   * correo unico:        Cliente.correoElectronico VARCHAR(150) NOT NULL UNIQUE
--   * contrasena (hash):   Cliente.contrasena VARCHAR(255) NOT NULL (cabe bcrypt/argon2)

-- ---------------------------------------------------------------------
-- 2. CUENTAS DE PRUEBA (hash viene de las variables de sesion, no del script)
--    3001 = administrador | 3002 = cliente normal (para probar acceso DENEGADO al panel)
-- ---------------------------------------------------------------------
INSERT INTO Cliente (idCliente, nombre, apellido, ciudad, contrasena, correoElectronico, codigoPostal, rol)
VALUES (3001, 'Admin', 'Prueba HU03', 'Guayaquil', @admin_hash, 'admin.hu03@test.local', '090101', 'administrador')
ON DUPLICATE KEY UPDATE contrasena = VALUES(contrasena), rol = VALUES(rol),
                        correoElectronico = VALUES(correoElectronico);

INSERT INTO Cliente (idCliente, nombre, apellido, ciudad, contrasena, correoElectronico, codigoPostal, rol)
VALUES (3002, 'Cliente', 'Sin Permisos HU03', 'Guayaquil', @cliente_hash, 'cliente.hu03@test.local', '090101', 'cliente')
ON DUPLICATE KEY UPDATE contrasena = VALUES(contrasena), rol = VALUES(rol),
                        correoElectronico = VALUES(correoElectronico);

-- ---------------------------------------------------------------------
-- 3. VERIFICACIONES (criterio 1: correo unico, hash, rol administrativo)
-- ---------------------------------------------------------------------
-- 3.1 La cuenta admin existe con rol administrativo y la contrasena parece un hash
--     (regex para bcrypt: $2a$, $2b$ o $2y$. Ajustar si el backend usa argon2, etc.)
SELECT idCliente, correoElectronico, rol,
       LENGTH(contrasena) AS largo_hash,
       contrasena REGEXP '^\\$2[aby]\\$' AS parece_bcrypt
FROM Cliente
WHERE idCliente IN (3001, 3002);
-- Esperado: 3001 -> administrador, parece_bcrypt = 1 | 3002 -> cliente, parece_bcrypt = 1

-- 3.2 Ninguna contrasena en texto plano en las cuentas de prueba (debe devolver 0 filas)
SELECT idCliente FROM Cliente
WHERE idCliente IN (3001, 3002) AND NOT (contrasena REGEXP '^\\$2[aby]\\$');

-- 3.3 Correos unicos (debe devolver 0 filas)
SELECT correoElectronico, COUNT(*) FROM Cliente
GROUP BY correoElectronico HAVING COUNT(*) > 1;

-- 3.4 Administradores existentes
SELECT idCliente, correoElectronico FROM Cliente WHERE rol = 'administrador';

-- 3.5 Prueba negativa: correo duplicado debe FALLAR por UNIQUE
-- INSERT INTO Cliente (nombre, apellido, contrasena, correoElectronico, rol)
-- VALUES ('X', 'Y', @admin_hash, 'admin.hu03@test.local', 'administrador');

-- ---------------------------------------------------------------------
-- 4. PRUEBAS DE ACCESO AL PANEL (manual, contra la aplicacion)
-- ---------------------------------------------------------------------
-- a) Iniciar sesion con admin.hu03@test.local  -> debe permitir el panel.
-- b) Iniciar sesion con cliente.hu03@test.local -> debe DENEGAR el panel.
-- c) Cerrar sesion y reintentar el panel       -> debe redirigir al login.

-- ---------------------------------------------------------------------
-- 5. PASOS PARA PREPARAR LA CUENTA EN LOCAL (sin guardar contrasenas en el repo)
-- ---------------------------------------------------------------------
-- 1) Elegir una contrasena local de prueba. NO escribirla en ningun archivo del repo.
-- 2) Generar el hash con el MISMO algoritmo que usa el backend. Ejemplos (bcrypt):
--      Node:   node -e "console.log(require('bcryptjs').hashSync(process.argv[1], 10))" 'MiClaveLocal'
--      Python: python -c "import bcrypt,sys;print(bcrypt.hashpw(sys.argv[1].encode(),bcrypt.gensalt()).decode())" 'MiClaveLocal'
--    (usar comillas simples: el hash contiene "$")
-- 3) Crear el archivo LOCAL hu03_local.sql con este contenido (hashes entre comillas simples):
--      SET @admin_hash   = '<hash generado para el admin>';
--      SET @cliente_hash = '<hash generado para el cliente>';
-- 4) Agregar al .gitignore:  hu03_local.sql
-- 5) Ejecutar ambos archivos en la misma sesion:
--      cat hu03_local.sql HU-03_cuenta_admin_prueba.sql | mysql -u <usuario> -p e_commercePacific
-- 6) Ejecutar las verificaciones de la seccion 3.
-- Para restablecer la clave: generar un hash nuevo, actualizar hu03_local.sql y repetir el paso 5.

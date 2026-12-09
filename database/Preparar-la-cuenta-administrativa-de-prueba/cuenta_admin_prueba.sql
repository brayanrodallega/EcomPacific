-- =====================================================================
-- [HU-03] Preparar la cuenta administrativa de prueba (#81)
-- Archivo: cuenta_admin_prueba.sql
-- =====================================================================
-- OBJETIVO      : Crear UNA cuenta de prueba con rol ADMIN en la tabla usuarios (modelo de
--                 autenticacion vigente) para validar el acceso al panel. El inicio de
--                 sesion NO consulta la tabla Cliente.
-- SOLO LOCAL    : Ejecutar unicamente en una base MySQL LOCAL, vacia y desechable, creada con
--                 las migraciones actuales de sprint-4 (no con el SQL del modelo inicial).
--                 NO ejecutar en Railway, con datos reales ni con la demo. No modifica cuentas
--                 existentes.
-- SIN CREDENCIALES EN EL REPO: el script no contiene contrasenas ni hashes. El hash lo
--                 genera el mecanismo del backend y se inyecta desde un archivo local
--                 que esta en .gitignore (ver seccion 5).
-- QUE HACE      : * No modifica el esquema (sin ALTER).
--                 * No usa IDs fijos (el id lo asigna AUTO_INCREMENT).
--                 * No usa ON DUPLICATE KEY UPDATE: si el correo de pruebas ya existe, no
--                   se toca nada (no cambia contrasena, correo ni rol de nadie).
--                 * Usa un correo exclusivo de pruebas; las cuentas preexistentes quedan
--                   intactas (se comprueba en la seccion 3).
-- SUPUESTOS A CONFIRMAR (ajustar en UN solo lugar: secciones 2 y 3 si los nombres cambian):
--                 tabla usuarios con columnas nombre, correo, password_hash, rol, y el
--                 valor de rol 'ADMIN'. Verificar con:  DESCRIBE usuarios;
-- REQUISITOS    : MySQL 8.0+. Sin "USE": indicar la base local en el comando (seccion 5).
-- COMO EJECUTAR : ver seccion 5.
-- =====================================================================

-- Correo EXCLUSIVO de pruebas (no corresponde a ninguna cuenta real ni de la demo).
SET @admin_email = 'admin.hu03@pacific-pruebas.local';

-- ---------------------------------------------------------------------
-- 1. FOTO DE LAS CUENTAS EXISTENTES (para comprobar luego que quedaron intactas)
-- ---------------------------------------------------------------------
DROP TEMPORARY TABLE IF EXISTS usuarios_antes;
CREATE TEMPORARY TABLE usuarios_antes AS
SELECT correo, rol, password_hash FROM usuarios;

-- ---------------------------------------------------------------------
-- 2. CREAR LA CUENTA ADMIN DE PRUEBA (solo si se cumplen TODAS las condiciones)
--    * @es_base_local = 1 : confirmacion explicita de que es una base local/de pruebas
--    * @admin_hash        : hash generado con el mecanismo del backend (no texto plano)
--    * el correo de pruebas todavia no existe (no se pisa ninguna cuenta)
-- ---------------------------------------------------------------------
INSERT INTO usuarios (nombre, correo, password_hash, rol)
SELECT 'Admin Prueba HU-03', @admin_email, @admin_hash, 'ADMIN'
FROM DUAL
WHERE @es_base_local = 1
  AND @admin_hash IS NOT NULL AND @admin_hash <> ''
  AND NOT EXISTS (SELECT 1 FROM usuarios WHERE correo = @admin_email);

-- 1 = cuenta creada. 0 = no se inserto nada: ver el motivo en 2.1.
SELECT ROW_COUNT() AS filas_insertadas;

-- 2.1 Diagnostico si filas_insertadas = 0
SELECT @es_base_local AS es_base_local,
       (@admin_hash IS NOT NULL AND @admin_hash <> '') AS hash_definido,
       EXISTS (SELECT 1 FROM usuarios WHERE correo = @admin_email) AS correo_ya_existe;
-- es_base_local debe ser 1, hash_definido 1. Si correo_ya_existe = 1 la cuenta ya estaba
-- creada (no se modifica); para recrearla ver la seccion 6.

-- ---------------------------------------------------------------------
-- 3. VERIFICACIONES
-- ---------------------------------------------------------------------
-- 3.1 El modelo permite identificar a un administrador: columnas de usuarios
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuarios';

-- 3.2 Correo unico: debe existir un indice UNIQUE sobre la columna correo (1 fila)
SELECT INDEX_NAME, COLUMN_NAME, NON_UNIQUE
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuarios'
  AND COLUMN_NAME = 'correo' AND NON_UNIQUE = 0;

-- 3.3 La cuenta de prueba: rol ADMIN y contrasena almacenada como hash (no texto plano).
--     La regex corresponde a bcrypt ($2a$, $2b$, $2y$); ajustarla si el backend usa otro
--     algoritmo. Esperado: rol = ADMIN, parece_bcrypt = 1.
SELECT correo, rol,
       LENGTH(password_hash) AS largo_hash,
       password_hash REGEXP '^\\$2[aby]\\$' AS parece_bcrypt
FROM usuarios
WHERE correo = @admin_email;

-- 3.4 Correo unico: una sola fila con el correo de pruebas (esperado: 1)
SELECT COUNT(*) AS cuentas_con_correo_de_pruebas FROM usuarios WHERE correo = @admin_email;

-- 3.5 Las cuentas preexistentes quedaron intactas (esperado: 0 filas modificadas o perdidas)
SELECT COUNT(*) AS cuentas_alteradas
FROM usuarios_antes a
LEFT JOIN usuarios u ON u.correo = a.correo AND u.rol = a.rol AND u.password_hash = a.password_hash
WHERE u.correo IS NULL;

-- 3.6 Prueba negativa (descomentar): un correo duplicado debe FALLAR por el indice UNIQUE.
-- INSERT INTO usuarios (nombre, correo, password_hash, rol)
-- VALUES ('Duplicado', @admin_email, @admin_hash, 'ADMIN');

-- ---------------------------------------------------------------------
-- 4. PRUEBAS DE ACCESO AL PANEL (manuales, contra el backend apuntando a la base LOCAL)
-- ---------------------------------------------------------------------
-- a) Iniciar sesion con admin.hu03@pacific-pruebas.local y la contrasena local -> permite el panel.
-- b) Iniciar sesion con una cuenta NO admin ya existente (sin modificarla)     -> debe denegar el panel.
-- c) Cerrar sesion y reintentar entrar al panel                                -> debe redirigir al login.
-- Dejar en el PR los pasos y el resultado de a) b) c), SIN mostrar la contrasena ni el hash.

-- ---------------------------------------------------------------------
-- 5. PASOS PARA PREPARAR LA CUENTA EN LOCAL (sin guardar credenciales en el repositorio)
-- ---------------------------------------------------------------------
-- 1) Crear una base MySQL local, vacia y desechable, con las migraciones actuales de sprint-4
--    y confirmar que la conexion apunta a ella (nunca Railway, datos reales ni la demo).
-- 2) Revisar el modelo:  DESCRIBE usuarios;  y ajustar nombres de columnas si difieren.
-- 3) Elegir una contrasena local de prueba. NO escribirla en ningun archivo del repo.
-- 4) Generar el hash con el MISMO mecanismo que usa el backend al registrar usuarios
--    (el mismo encoder/funcion de hash; no un algoritmo distinto).
-- 5) Crear el archivo LOCAL  cuenta_admin_prueba.local.sql  con:
--        SET @es_base_local = 1;
--        SET @admin_hash    = '<hash generado por el backend>';
--    y agregar al .gitignore:  cuenta_admin_prueba.local.sql
-- 6) Ejecutar ambos archivos en la misma sesion, indicando la base local:
--        cat cuenta_admin_prueba.local.sql cuenta_admin_prueba.sql | mysql -u <usuario> -p <base_local>
-- 7) Revisar filas_insertadas = 1 y las verificaciones de la seccion 3.
-- Alternativa: crear la cuenta con el propio mecanismo del backend (seed o registro) en el
-- entorno local usando el correo de pruebas, y validar con la seccion 3.

-- ---------------------------------------------------------------------
-- 6. RETIRAR LA CUENTA DE PRUEBA (solo en la base local; afecta UNICAMENTE el correo de pruebas)
-- ---------------------------------------------------------------------
-- DELETE FROM usuarios WHERE correo = 'admin.hu03@pacific-pruebas.local';

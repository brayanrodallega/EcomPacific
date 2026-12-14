--  #81 | Cuenta administrativa de prueba.
-- MySQL 8. Solo en una base local desechable con las migraciones vigentes.
-- En la misma sesión: USE ecopacific_qa; SET @ECO_QA_LOCAL = 1;
SET @eco_qa_ok = COALESCE(@ECO_QA_LOCAL,0)=1 AND COALESCE(REGEXP_LIKE(DATABASE(),'^ecopacific_qa(_[a-z0-9]+)*$','c'),0);
SELECT IF(@eco_qa_ok,'QA local habilitado','OMITIDO: selecciona una base QA local y autoriza esta sesión') AS entorno;

-- Opcional: define @ECO_QA_ADMIN_HASH en privado con un hash bcrypt de una clave ficticia creado con bcrypt del backend.
-- Si no se define, este archivo solo comprueba la cuenta existente; puedes usar el seeder de usuarios demo vigente en local.
-- Después inicia sesión en el panel o en POST /api/auth/login y registra la verificación sin capturar credenciales.
SET @eco_qa_email = 'admin.qa@ecopacific.example';
INSERT INTO usuarios (email,password,nombre,rol,activo,intentos_login,creado_en,actualizado_en)
SELECT @eco_qa_email,@ECO_QA_ADMIN_HASH,'Admin QA EcoPacific','ADMIN',1,0,NOW(),NOW()
WHERE @eco_qa_ok AND LENGTH(COALESCE(@ECO_QA_ADMIN_HASH,''))=60
AND LEFT(@ECO_QA_ADMIN_HASH,4) IN ('$2a$','$2b$','$2y$')
AND NOT EXISTS(SELECT 1 FROM usuarios u WHERE BINARY u.email=BINARY @eco_qa_email);
SELECT email,rol,activo,(LENGTH(password)=60 AND LEFT(password,4) IN ('$2a$','$2b$','$2y$')) AS tiene_hash_bcrypt
FROM usuarios WHERE @eco_qa_ok AND BINARY email IN (BINARY @eco_qa_email,BINARY 'admin@ecompacific.com') AND rol='ADMIN';

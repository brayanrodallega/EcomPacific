# HU-03 — Autenticación administrativa

## Alcance implementado

Se implementó el módulo de autenticación del backend y se dejó cerrado por defecto el acceso a los endpoints que no están marcados como públicos.

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `POST` | `/api/auth/login` | Público | Valida credenciales y entrega `accessToken` + `refreshToken` |
| `POST` | `/api/auth/refresh` | Público (requiere refresh token) | Rota el refresh token y entrega un nuevo par de tokens |
| `POST` | `/api/auth/logout` | Autenticado | Revoca el refresh token del usuario |
| `GET` | `/api/auth/me` | Autenticado | Devuelve el perfil del usuario de la sesión |
| `GET` | `/api/auth/admin/verificacion` | Solo `ADMIN` | Endpoint de control para demostrar el guard de roles |

## Archivos principales

- `backend/src/modules/autenticacion/autenticacion.module.ts`
- `backend/src/modules/autenticacion/controllers/autenticacion.controller.ts`
- `backend/src/modules/autenticacion/services/autenticacion.service.ts`
- `backend/src/modules/autenticacion/repositories/usuario.repository.ts`
- `backend/src/modules/autenticacion/entities/usuario.entity.ts`
- `backend/src/modules/autenticacion/strategies/jwt.strategy.ts`
- `backend/src/modules/autenticacion/guards/jwt-auth.guard.ts`
- `backend/src/modules/autenticacion/guards/roles.guard.ts`
- `backend/src/modules/autenticacion/decorators/publico.decorator.ts`
- `backend/src/modules/autenticacion/decorators/roles.decorator.ts`
- `backend/src/modules/autenticacion/decorators/usuario-actual.decorator.ts`
- `backend/src/modules/autenticacion/dto/login.dto.ts`
- `backend/src/modules/autenticacion/dto/refresh-token.dto.ts`
- `backend/src/modules/autenticacion/dto/sesion-respuesta.dto.ts`
- `backend/src/seeders/20261124000000-usuarios-demo.js`

## Decisiones de seguridad

- **Contraseñas con bcrypt.** La contraseña almacenada en `usuarios.password` se compara con `bcrypt.compare`.
- **Mensaje genérico.** Tanto un correo inexistente como una contraseña incorrecta responden `401` con `"Credenciales inválidas"`. Para un correo inexistente se ejecuta igualmente una comparación bcrypt ficticia, de modo que el tiempo de respuesta no revele si el usuario existe.
- **Tokens.**
  - `accessToken`: 15 minutos (`JWT_EXPIRES_IN`).
  - `refreshToken`: 7 días (`JWT_REFRESH_EXPIRES_IN`).
- **Refresh token rotado y guardado hasheado.** En cada login/refresh se genera un `jti` aleatorio y el token se guarda en `usuarios.refresh_token` como hash SHA-256. Al renovar, el token anterior deja de ser válido.
- **Bloqueo por intentos fallidos.** Tras 5 intentos fallidos la cuenta queda bloqueada 15 minutos (`intentos_login`, `bloqueado_hasta`). El bloqueo se libera automáticamente al vencer.
- **Guard global cerrado por defecto.** `JwtAuthGuard` y `RolesGuard` se registran como `APP_GUARD`. Solo los endpoints con `@Publico()` quedan abiertos; los endpoints administrativos se protegen con `@Roles(RolUsuario.ADMIN)`. Así HU-04 y HU-05 no dependen de recordar agregar el guard manualmente.
- **Catálogo público.** `ProductosController` conserva `@Publico()` para no romper HU-01/HU-02.

## Cierre de sesión y expiración

- `POST /api/auth/logout` requiere un access token válido y borra `refresh_token` en la base de datos.
- Después del logout, el refresh token deja de servir inmediatamente (`401`).
- El access token ya emitido **sigue siendo válido hasta que expira** (15 minutos), porque es un JWT sin estado. Esto es el comportamiento esperado de un access token de corta duración; el cierre de sesión efectivo se garantiza al no poder renovar.
- Un access token expirado devuelve `401` y el cliente debe renovarlo con `/auth/refresh` o volver a iniciar sesión.
- Un access token no sirve como refresh token (`type` distinto) y devuelve `401`.

## Usuarios de prueba

Seeder idempotente: `backend/src/seeders/20261124000000-usuarios-demo.js`.

| Email | Contraseña | Rol |
|---|---|---|
| `admin@ecompacific.com` | `Admin123!` | `ADMIN` |
| `vendedor.prueba@ecompacific.com` | `Vendedor123!` | `VENDEDOR` |

Ejecución:

```bash
cd backend
npx sequelize-cli db:seed --seed 20261124000000-usuarios-demo.js
```

## Probar desde Swagger

Swagger está disponible en `http://localhost:<puerto>/docs` y registra el esquema `bearer` con `.addBearerAuth()` en `backend/src/main.ts`.

1. Ejecutar `POST /api/auth/login` y copiar `data.accessToken`.
2. Pulsar el botón **Authorize** (icono de candado) y pegar el token sin el prefijo `Bearer`.
3. Ejecutar `GET /api/auth/me` o `GET /api/auth/admin/verificacion`.

Sin este registro, los endpoints con `@ApiBearerAuth()` aparecen sin candado y Swagger UI no permite enviar el token.

## Resultados de las pruebas

Servidor levantado con `npm run build` y `PORT=3002 node dist/src/main`. Base de datos `ecompacific` con la tabla `usuarios`.

| # | Caso | Resultado esperado | Resultado obtenido |
|---:|---|---|---|
| 1 | Login con `admin@ecompacific.com` / `Admin123!` | `200` con tokens | `200` ✅ |
| 2 | Login con contraseña incorrecta | `401` genérico | `401` `"Credenciales inválidas"` ✅ |
| 3 | Login con correo inexistente | `401` genérico | `401` `"Credenciales inválidas"` ✅ |
| 4 | `GET /auth/me` con token de admin | `200` con perfil | `200` ✅ |
| 5 | Endpoint admin con token `ADMIN` | `200` | `200` ✅ |
| 6 | Endpoint admin sin token | `401` | `401` ✅ |
| 7 | Endpoint admin con token `VENDEDOR` | `403` | `403` ✅ |
| 8 | `POST /auth/refresh` con refresh válido | `200` con tokens nuevos | `200` ✅ |
| 9 | Reutilizar el refresh anterior | `401` | `401` ✅ |
| 10 | `POST /auth/logout` con token válido | `200` | `200` ✅ |
| 11 | Refresh después del logout | `401` | `401` ✅ |
| 12 | Access token usado como refresh | `401` | `401` ✅ |
| 13 | Access token expirado | `401` | `401` ✅ |
| 14 | Catálogo público sin token | `200` | `200` ✅ |
| 15 | 5 intentos fallidos seguidos | `401` en cada uno | `401` ×5 ✅ |
| 16 | Login con la cuenta ya bloqueada | `401` con bloqueo | `401` `"Cuenta bloqueada temporalmente..."` ✅ |

### 1. Login administrativo correcto

**Resultado:** `200 OK`

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "usuario": {
      "id": 1,
      "email": "admin@ecompacific.com",
      "nombre": "Administrador",
      "rol": "ADMIN"
    }
  },
  "timestamp": "2026-12-01T19:33:52.995Z",
  "path": "/api/auth/login"
}
```

### 2. Credenciales incorrectas

**Resultado:** `401 Unauthorized`

```json
{
  "message": "Credenciales inválidas",
  "error": "Unauthorized",
  "statusCode": 401
}
```

Se obtuvo la misma respuesta para contraseña incorrecta y para correo inexistente.

### 3. Endpoint administrativo sin token

**Resultado:** `401 Unauthorized`

```json
{
  "message": "Token inválido o expirado",
  "error": "Unauthorized",
  "statusCode": 401
}
```

### 4. Endpoint administrativo con rol `VENDEDOR`

**Resultado:** `403 Forbidden`

```json
{
  "message": "No tienes permisos para acceder a este recurso",
  "error": "Forbidden",
  "statusCode": 403
}
```

### 5. Endpoint administrativo con rol `ADMIN`

**Resultado:** `200 OK`

```json
{
  "success": true,
  "data": {
    "mensaje": "Acceso administrativo autorizado",
    "usuario": {
      "sub": 1,
      "email": "admin@ecompacific.com",
      "rol": "ADMIN",
      "nombre": "Administrador"
    }
  },
  "timestamp": "2026-12-01T19:33:53.335Z",
  "path": "/api/auth/admin/verificacion"
}
```

### 6. Refresh válido y reutilización del anterior

Renovación correcta: `200 OK` con un par de tokens nuevo.

Reutilizar el refresh anterior devuelve:

```json
{
  "message": "Token de refresco inválido",
  "error": "Unauthorized",
  "statusCode": 401
}
```

### 7. Logout y refresh posterior

`POST /api/auth/logout` → `200 OK`:

```json
{
  "success": true,
  "data": { "mensaje": "Sesión cerrada correctamente" },
  "timestamp": "2026-12-01T19:33:53.519Z",
  "path": "/api/auth/logout"
}
```

Intentar renovar con el refresh que estaba activo antes del logout devuelve `401` `"Token de refresco inválido"`.

### 8. Bloqueo por intentos fallidos

Cinco intentos fallidos consecutivos devolvieron `401`. El siguiente intento, ya con la cuenta bloqueada, devolvió:

```json
{
  "message": "Cuenta bloqueada temporalmente. Intente más tarde.",
  "error": "Unauthorized",
  "statusCode": 401
}
```

### 9. Catálogo público

`GET /api/productos` sin cabecera `Authorization` devuelve `200 OK`, por lo que la autenticación no rompe el catálogo de HU-01.

## Conclusión

La autenticación administrativa cumple lo pedido:

- Login con credenciales válidas entrega tokens y perfil.
- Credenciales incorrectas se rechazan con un mensaje genérico.
- Las operaciones administrativas quedan bloqueadas sin sesión (`401`) y sin el rol adecuado (`403`).
- El cierre de sesión revoca el refresh token y la expiración de tokens está documentada y probada.
- El catálogo público sigue disponible sin autenticación.

## Aprovisionamiento inicial en el entorno de entrega

Ejecutar las migraciones antes del alta. No usar seeders de demostración, cuentas conocidas ni SQL de `database/qa` en producción. No hay un endpoint público de registro administrativo.

Desde una terminal privada con acceso a la red del backend en Railway, verificar el entorno y el nombre de la base. La sesión debe tener inyectadas las variables del servicio `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` y `DB_NAME`. Usar la red privada, o, si está autorizado el acceso externo, habilitar TLS verificado configurando `DB_SSL_CA_BASE64` con una CA de confianza. No se debe usar un túnel público sin TLS.

Desde `backend`, en Bash, sustituir los tres argumentos no secretos por los valores verificados:

```bash
(
  set +x
  read -r -s -p 'Contraseña nueva del administrador: ' ADMIN_PASSWORD &&
    printf '%s' "$ADMIN_PASSWORD" |
      node scripts/provision-initial-admin.cjs 'NOMBRE_BASE_VERIFICADO' 'CORREO_ADMIN' 'Nombre del administrador'
)
```

Generar una contraseña única de 16 a 72 bytes y guardarla en el gestor autorizado. La contraseña entra por stdin, no como argumento, archivo o variable persistente del servicio. El script usa bcrypt, comprueba la base elegida y serializa el alta inicial. Si ya existe un administrador o ese correo está registrado, rechaza la operación sin cambiar la cuenta. La recuperación o rotación posterior es una operación separada. No ejecutar automáticamente durante build/start.

Comprobar por HTTPS el acceso al panel y verificar que una ventana sin sesión no puede entrar. No copiar credenciales, hashes, tokens ni cabeceras a GitHub o a las capturas.

# EcomPacific Backend

API REST desarrollada con NestJS, TypeScript, Sequelize y MySQL.

## Estado implementado

- Catálogo público: `GET /api/productos` y `GET /api/productos/:id`.
- Creación de productos: `POST /api/productos`, protegido para roles `ADMIN` y `VENDEDOR`; guarda producto e inventario inicial en una transacción.
- Autenticación: `POST /api/auth/login`, `GET /api/auth/me` y `POST /api/auth/logout`.
- Migraciones para `categorias`, `producto`, `inventario` y `usuarios`.
- Seeder de productos ilustrativos; no crea cuentas de usuario.

La edición/eliminación de productos, el CRUD de usuarios y categorías, el carrito y las órdenes aún no están implementados.

## Requisitos y configuración

Necesitas Node.js `^20.19.0` o `>=22.12.0`, npm y MySQL 8. Copia `.env.example` como `.env` y completa la conexión a una base de datos existente. Configura `JWT_SECRET` y `JWT_REFRESH_SECRET` con secretos aleatorios distintos de 32 caracteres o más. En local, el frontend Vite usa `http://localhost:5173`; ajusta `CORS_ORIGIN` si cambias ese origen.

```powershell
npm install
npm run db:migrate
npm run db:seed
npm run start:dev
```

La API escucha por defecto en `http://localhost:3000`, usa el prefijo `/api` y publica Swagger en `http://localhost:3000/docs`.

## Sesiones

El login recibe `{ "email": "...", "password": "..." }`. La respuesta coloca el JWT en una cookie `HttpOnly`, `SameSite=Lax` y `Secure` en producción. `/auth/me` y `/auth/logout` requieren una sesión vigente. El logout borra la cookie e invalida el token guardado en `usuarios.refresh_token`. Tras cinco contraseñas incorrectas, la cuenta queda bloqueada durante 15 minutos.

Las cuentas se deben crear por un flujo autorizado en la base de datos y guardar las contraseñas con bcrypt; el proyecto todavía no incluye registro ni una cuenta inicial. La aplicación web permite `/admin` únicamente para roles `ADMIN` y `VENDEDOR`. Consulta [docs/autenticacion.md](docs/autenticacion.md) para el flujo de usuario.

## Scripts

| Comando | Función |
|---|---|
| `npm run start:dev` | Servidor de desarrollo con recarga |
| `npm run build` | Compila NestJS |
| `npm run start:prod` | Ejecuta la compilación |
| `npm run db:migrate` | Aplica migraciones |
| `npm run db:migrate:undo` | Revierte la última migración |
| `npm run db:seed` | Inserta productos de demostración |

En producción, aplica cambios de esquema con migraciones; `synchronize` está habilitado únicamente fuera de `NODE_ENV=production`.

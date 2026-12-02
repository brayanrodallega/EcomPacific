# EcomPacific

EcomPacific es una tienda web en desarrollo. Actualmente incluye un catálogo de demostración en React, endpoints públicos de productos en NestJS y autenticación con sesión JWT para cuentas registradas. El carrito, los pedidos y la administración de productos todavía no están implementados.

## Estado actual

| Área | Estado |
|---|---|
| Frontend React, TypeScript y Vite | Catálogo y detalle de producto con datos ilustrativos; inicio de sesión; rutas privadas para cuentas administrativas. |
| Backend NestJS y Sequelize | API de productos y endpoints de inicio, consulta y cierre de sesión. |
| Base de datos MySQL | Migraciones para usuarios, categorías, productos e inventario; seeder de productos de demostración. |
| Pendiente | Integrar el catálogo web con la API; CRUD de productos y categorías; carrito y pedidos; panel de administración funcional y registro de usuarios. |

La ruta `/admin` es una pantalla de sesión básica protegida por rol. Aún no contiene herramientas de administración. La interfaz de catálogo usa datos locales definidos en `frontend/frontend-app/src/services/productService.ts`; el backend sí ofrece `GET /api/productos` y `GET /api/productos/:id`.

## Requisitos

- Node.js `^20.19.0` o `>=22.12.0` y npm (requisito de Vite 8).
- MySQL 8, con una base de datos llamada `ecompacific` (o el nombre configurado en `.env`).

## Inicio local

1. Configura MySQL y crea la base de datos. Desde `backend`, copia `.env.example` a `.env`, define credenciales y reemplaza los secretos JWT por dos valores aleatorios distintos de al menos 32 caracteres.
2. Instala dependencias y aplica migraciones/seeder:

   ```powershell
   cd backend
   npm install
   npm run db:migrate
   npm run db:seed
   npm run start:dev
   ```

3. En otra terminal, inicia el frontend:

   ```powershell
   cd frontend/frontend-app
   npm install
   npm run dev
   ```

Vite muestra la URL local, habitualmente `http://localhost:5173`. El proxy `/api` apunta por defecto a `http://localhost:3000`; puedes cambiarlo con `VITE_API_PROXY_TARGET`.

## Inicio de sesión

La interfaz ofrece `/login`. El backend dispone de `POST /api/auth/login`, `GET /api/auth/me` y `POST /api/auth/logout`. La sesión se mantiene en una cookie `HttpOnly` y el token se invalida en el servidor al cerrar sesión. Se requiere una cuenta existente en `usuarios` cuya contraseña esté cifrada con bcrypt; no hay registro ni usuario administrativo predeterminado. La configuración y los detalles están en [backend/docs/autenticacion.md](backend/docs/autenticacion.md).

## Estructura

```text
backend/                    API NestJS, migraciones, datos de demostración
frontend/frontend-app/      Aplicación web React
database/                   Diagramas y script SQL de referencia
```

Las migraciones de Sequelize son la fuente de esquema para el flujo de desarrollo documentado. `DatabaseModule` tiene sincronización automática fuera de producción; no uses esa sincronización como mecanismo de cambios de esquema en producción.

## API y documentación

Con el backend iniciado, Swagger está disponible en `http://localhost:3000/docs`. Los endpoints implementados son:

| Método | Ruta | Acceso |
|---|---|---|
| `GET` | `/api/productos` | Público |
| `GET` | `/api/productos/:id` | Público |
| `POST` | `/api/auth/login` | Público; establece la cookie de sesión |
| `GET` | `/api/auth/me` | Requiere sesión |
| `POST` | `/api/auth/logout` | Requiere sesión |

Las respuestas exitosas usan `{ success, data, timestamp, path }`.

Consulta [LICENSE](LICENSE) para las condiciones de uso.

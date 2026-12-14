# EcoPacific: backend

API REST de EcoPacific. Administra el catálogo, las existencias y los pedidos contraentrega. El cliente ve el catálogo y puede hacer un pedido sin crear cuenta. Solo el administrador puede modificar productos, ajustar stock y gestionar pedidos. El carrito se conserva en el navegador; no hay un módulo REST de carrito.

[Abrir la demo](https://ecopacific-frontend.up.railway.app/) · [Guía general](../README.md) · [Documentación técnica](../docs/backend/) · [Railway](https://github.com/brayanrodallega/EcomPacific/wiki/Despliegue-en-Railway)

## Stack y estructura

Node.js 24 LTS, NestJS 10, TypeScript, Sequelize 6, MySQL 8 y Passport/JWT. Swagger documenta el contrato HTTP en los entornos donde se habilita.

| Módulo | Responsabilidad |
| --- | --- |
| `autenticacion` | Acceso, renovación y cierre de sesión; validación de tokens y roles. |
| `productos` | Catálogo y detalle públicos, búsqueda y filtros; creación, edición y visibilidad del catálogo administrativo. |
| `categorias` | Listado de categorías para formularios administrativos. El catálogo devuelve las categorías de sus productos. |
| `inventario` | Existencias, descuento para registrar el pedido y restitución para cancelarlo. Un ajuste administrativo desactualizado se rechaza. |
| `pedidos` | Pedido contraentrega, historial y transiciones de estado. |
| `compartido` | Conexión y componentes compartidos. |

Los controladores reciben HTTP, los servicios aplican las reglas y los repositorios consultan MySQL. Las migraciones en [`src/migrations`](src/migrations/) son la fuente de verdad del esquema de ejecución.

## Ejecutar en local

Desde la raíz del repositorio, con Node.js 24 LTS y MySQL 8:

```bash
cd backend
npm install --package-lock=false
cp -n .env.example .env
```

Usa el comando anterior mientras el archivo de bloqueo del backend esté desincronizado; `npm ci` no es la ruta de instalación validada aquí. Crea una base MySQL local desechable, por ejemplo `ecompacific`, y completa los datos `DB_*` en el `.env`. Genera dos secretos distintos de al menos 32 caracteres para `JWT_SECRET` y `JWT_REFRESH_SECRET`. Con la interfaz local en Vite, configura `FRONTEND_URL=http://localhost:5173` y `CORS_ORIGIN=http://localhost:5173`. No subas secretos ni archivos `.env` al repositorio.

```bash
npm run db:migrate
# Opcional, solo en una base local desechable:
# npm run db:seed
node --env-file=.env ./node_modules/@nestjs/cli/bin/nest.js start --watch
```

La API local responde en [`http://localhost:3000/api/productos`](http://localhost:3000/api/productos). Un catálogo vacío en una base recién migrada es normal. No ejecutes los datos de prueba en producción. Para el entorno de entrega se usa el [procedimiento de alta administrativa](../docs/backend/HU-03-autenticacion-administrativa.md#aprovisionamiento-inicial-en-el-entorno-de-entrega).

## Rutas principales

El prefijo predeterminado para las rutas de negocio es `/api`. En local, [Swagger](http://localhost:3000/docs) está disponible si `SWAGGER_ENABLED=true` y `SWAGGER_PATH=docs`.

| Ruta | Acceso y función |
| --- | --- |
| `GET /api/productos`, `GET /api/productos/:id` | Público. Lista o ficha de productos activos. El listado admite `buscar` e `idCategoria`. |
| `POST /api/auth/login`, `POST /api/auth/refresh` | Iniciar o renovar sesión con credenciales o token válidos. No hay registro público de administradores. |
| `GET /api/auth/me`, `POST /api/auth/logout` | Sesión autenticada; consultar el perfil o cerrar sesión. |
| `GET /api/categorias` | Administrador; categorías disponibles para el panel. |
| `GET /api/productos/admin`, `GET /api/productos/:id/detalle` | Administrador; listado y detalle editables. |
| `POST /api/productos`; `PATCH /api/productos/:id`, `/api/productos/:id/visibilidad`, `/api/productos/:id/existencias` | Administrador; crear y editar, cambiar visibilidad o ajustar existencias. |
| `POST /api/pedidos` | Público. Registra un pedido para recoger y pagar en tienda. El servidor calcula el total y descuenta stock en una transacción. Usa `codigoSolicitud` para reconocer un reintento de la misma solicitud. |
| `GET /api/pedidos`, `GET /api/pedidos/:id` | Administrador; listado y detalle de pedidos. |
| `PATCH /api/pedidos/:id/estado` | Administrador; aplica transiciones permitidas, registra el cambio y restituye existencias una sola vez al cancelar. |

Consulta los contratos de [búsqueda](../docs/backend/HU-13-catalogo-busqueda.md), [existencias](../docs/backend/HU-07-ajuste-existencias.md), [registro de pedidos](../docs/backend/HU-10-registro-pedidos.md) y [estados](../docs/backend/HU-12-estados-pedidos.md).

## Verificación y despliegue

```bash
npm run build
npm test -- --runInBand
```

La revisión de la versión desplegada verificó 118 pruebas de Jest y las migraciones sobre MySQL vacío. El script `test:e2e` no tiene pruebas asociadas en el repositorio, y el lint del backend no tiene configuración funcional. La evidencia de los recorridos de integración está en la [wiki](https://github.com/brayanrodallega/EcomPacific/wiki/Pruebas-integradas-del-cat%C3%A1logo-y-la-administraci%C3%B3n).

Producción se despliega en Railway desde `main`. El backend aplica las migraciones versionadas antes de arrancar. La [guía de despliegue](https://github.com/brayanrodallega/EcomPacific/wiki/Despliegue-en-Railway) registra el dominio actual y lo comprobado en producción.

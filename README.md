# EcomPacific

EcomPacific es una plataforma de comercio electrónico para que una tienda publique sus productos y gestione existencias y pedidos desde un solo lugar. El alcance incluye catálogo público, carrito y pedidos como invitado con pago al recoger en tienda. La administración del catálogo se realiza desde un panel con acceso restringido.

[Abrir demo de EcoPacific](https://ecopacific-frontend.up.railway.app/) · [Despliegue en Railway](https://github.com/brayanrodallega/EcomPacific/wiki/Despliegue-en-Railway)

La rama `main` contiene la versión desplegada. La demo usa datos de ejemplo; no ingreses datos personales ni confirmes pedidos de prueba en el sitio público.

## Funcionalidades

| Historia | Flujo disponible |
| --- | --- |
| HU-01 · Catálogo | Ver productos activos, precios y disponibilidad sin iniciar sesión. |
| HU-02 · Detalle | Consultar la información de un producto activo; identificar si está agotado. |
| HU-03 · Acceso administrativo | Iniciar y cerrar sesión con una cuenta de administrador. |
| HU-04 · Creación de productos | Registrar un producto desde el panel, con sus existencias iniciales y su visibilidad. |
| HU-05 · Edición de productos | Abrir un producto activo o inactivo, editar sus datos comerciales y comprobar el cambio en el listado. La edición conserva los campos que no se modifican; las reglas de visibilidad e inventario se describen aparte. |
| HU-06–07 · Visibilidad e inventario | Activar o desactivar productos y ajustar stock. Ante un ajuste basado en datos desactualizados, revisar las existencias antes de reintentar. |
| HU-08–09 · Carrito | Agregar y quitar productos, cambiar cantidades y revisar avisos de precio o disponibilidad. El carrito no reserva inventario. |
| HU-10 · Pedido | Confirmar como invitado para recoger y pagar en tienda. El pedido confirmado descuenta existencias. Reintentar una solicitud con el mismo código no crea otro pedido. |
| HU-11–12 · Gestión de pedidos | Consultar pedidos como administrador, registrar cambios de estado y cancelar con restitución única de inventario. |
| HU-13 · Búsqueda | Buscar por nombre y combinar con un filtro de categoría en el catálogo público. |

## Tecnologías y arquitectura

| Componente | Tecnologías | Responsabilidad |
| --- | --- | --- |
| Frontend | React 19, TypeScript, Vite y React Router | Presentar el catálogo y el panel administrativo, gestionar la navegación y consumir la API REST. |
| Backend | Node.js, NestJS 10, TypeScript, Sequelize 6, Passport/JWT y Swagger | Validar solicitudes, controlar el acceso administrativo y aplicar las reglas de productos e inventario. |
| Base de datos | MySQL 8 y Sequelize CLI | Guardar categorías, productos, existencias y cuentas. Las migraciones mantienen el esquema de la aplicación. |

El navegador consume la API REST por HTTP. Solo el backend se conecta a MySQL.

## Estructura del repositorio

| Ruta | Qué contiene |
| --- | --- |
| [`frontend/frontend-app/`](frontend/frontend-app/) | Aplicación web y servicios que consumen la API. |
| [`backend/`](backend/) | API REST, módulos de negocio y migraciones. |
| [`database/`](database/) | Diagramas, modelo relacional y SQL del diseño inicial. |
| [`docs/`](docs/) | Contratos, decisiones y evidencias técnicas de las historias. |

```text
EcomPacific/
├── backend/                  # API REST y migraciones
├── frontend/
│   └── frontend-app/         # Aplicación web
├── database/                 # Diagramas, modelo relacional y SQL de diseño
├── docs/                     # Contratos y evidencias técnicas por historia
├── README.md                 # Guía general del repositorio
└── LICENSE
```

### Frontend: organización por responsabilidades

- **Presentación (`pages/`, `components/` y estilos):** muestra el catálogo, el detalle, el acceso y la administración.
- **Lógica de aplicación:** las páginas coordinan el estado y los flujos de uso. Por ahora esa lógica no se separa en una carpeta `application/`.
- **Infraestructura (`services/`):** concentra las peticiones HTTP y la comunicación con la API.
- **Tipos (`types/`):** describen los datos que intercambia el frontend con el backend.

```text
frontend/frontend-app/
├── public/                   # Archivos públicos
├── src/
│   ├── assets/               # Recursos de la interfaz
│   ├── components/           # Componentes reutilizables
│   ├── pages/                # Catálogo, detalle, acceso y administración
│   ├── services/             # Cliente HTTP y servicios de la API
│   ├── types/                # Tipos TypeScript
│   ├── App.tsx               # Rutas y estructura de la aplicación
│   └── main.tsx              # Punto de entrada
├── package.json
└── vite.config.ts
```

El detalle del proyecto frontend está en [`frontend/frontend-app/README.md`](frontend/frontend-app/README.md).

### Backend: arquitectura modular

NestJS agrupa el código por funcionalidad. En `productos`, los controladores reciben las solicitudes, los DTO validan los datos de entrada, los servicios aplican las reglas de negocio y los repositorios acceden a MySQL con los modelos de Sequelize. El módulo de autenticación gestiona el acceso administrativo y la validación de tokens y roles.

```text
backend/
├── src/
│   ├── config/               # Configuración de la API y de MySQL
│   ├── core/                 # Filtros, pipes, guards e interceptores
│   ├── middlewares/          # Procesamiento transversal de solicitudes
│   ├── modules/
│   │   ├── productos/
│   │   │   ├── controllers/
│   │   │   ├── services/
│   │   │   ├── repositories/
│   │   │   ├── entities/
│   │   │   ├── dto/
│   │   │   └── productos.module.ts
│   │   ├── autenticacion/    # Login administrativo, JWT y roles
│   │   ├── categorias/       # Modelo de categorías
│   │   ├── inventario/       # Modelo de existencias
│   │   └── compartido/       # Conexión de Sequelize
│   ├── migrations/           # Evolución del esquema
│   ├── seeders/              # Datos locales de prueba
│   ├── app.module.ts
│   └── main.ts
├── test/
├── .env.example              # Plantilla de entorno del backend
├── .sequelizerc               # Rutas de Sequelize CLI
├── package.json
└── tsconfig.json
```

El árbol muestra las carpetas que intervienen en los flujos descritos. Los detalles técnicos se consultan en [`backend/README.md`](backend/README.md); para arrancar esta rama usa los pasos de esta guía.

### Base de datos

En `database/` se conservan los tres entregables del diseño inicial:

- [Diagrama entidad–relación](database/ModeloER.jpeg): entidades, relaciones y cardinalidades.
- [Modelo relacional](database/modelorelacional.jpeg): tablas y relaciones mediante claves.
- [Script SQL inicial](database/eccomercePacific.sql): definición de referencia del esquema en MySQL.

La aplicación se instala con las [migraciones versionadas de Sequelize](backend/src/migrations/), que crean el esquema usado por el backend. No apliques también el SQL de diseño sobre esa misma base. MySQL Workbench es opcional si prefieres administrar la instancia desde una interfaz gráfica.

## Configuración del entorno

El backend mantiene una [plantilla `.env.example`](backend/.env.example) en el repositorio. Cópiala como `backend/.env` y ajusta tus valores locales. Para el frontend, crea `frontend/frontend-app/.env.local`. No publiques los archivos locales con credenciales: las variables `VITE_*` son visibles en el navegador.

| Archivo | Variables | Configuración local |
| --- | --- | --- |
| `backend/.env` | `NODE_ENV`, `PORT`, `API_PREFIX` | `development`, `3000`, `api`. |
| `backend/.env` | `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | `localhost`, `3306`, `ecompacific` y las credenciales de tu cuenta local. |
| `backend/.env` | `JWT_SECRET`, `JWT_REFRESH_SECRET`, `JWT_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN` | Dos secretos distintos y los tiempos de vigencia de los tokens; la plantilla propone `15m` y `7d`. |
| `backend/.env` | `FRONTEND_URL`, `CORS_ORIGIN` | `http://localhost:5173` para ejecutar con Vite. |
| `backend/.env` | `BCRYPT_ROUNDS`, `SWAGGER_ENABLED`, `SWAGGER_PATH` | `10`, `true` y `docs` en la plantilla. |
| `frontend/frontend-app/.env.local` | `VITE_API_BASE_URL` | `http://localhost:3000/api` para consultar la API real. |
| `frontend/frontend-app/.env.local` | `VITE_ECO_MODE` | Déjala sin definir para usar la API real; `mock` activa los datos de demostración. |

## Ejecutar en local

Necesitas Git, Node.js 24 LTS con npm y MySQL 8 en ejecución. Usa una base local de desarrollo. Esta guía usa `localhost:3000` para la API y `localhost:5173` para el frontend; mantén el mismo host en la URL del navegador y en la configuración de CORS.

### 1. Preparar la base de datos y el backend

Desde la raíz del repositorio, en una terminal:

```bash
cd backend
npm install --package-lock=false
cp -n .env.example .env
```

Para el backend usa el comando anterior: el archivo de bloqueo de dependencias aún no está sincronizado y `npm ci` falla en ese directorio. En el frontend sí se usa `npm ci`.

Crea una base vacía llamada `ecompacific` en MySQL (por ejemplo, ejecuta `CREATE DATABASE ecompacific CHARACTER SET utf8mb4;` desde una sesión con permisos) y usa una cuenta local con permisos sobre ella para aplicar las migraciones. En el `.env` que acabas de preparar, completa `DB_USER` y `DB_PASSWORD` con los valores de esa cuenta. Ajusta `DB_HOST`, `DB_PORT` o `DB_NAME` si tu instalación es distinta.

Cambia `JWT_SECRET` y `JWT_REFRESH_SECRET` por dos valores distintos de al menos 32 caracteres. Puedes ejecutar `openssl rand -hex 32` dos veces para generarlos. El ejemplo del backend trae el puerto 4200: cambia el origen a 5173 en ambas líneas del archivo:

```dotenv
FRONTEND_URL=http://localhost:5173
CORS_ORIGIN=http://localhost:5173
```

Deja `PORT=3000` y `API_PREFIX=api` para seguir los ejemplos de abajo. No subas el `.env` ni uses secretos reales en variables del frontend.

En esa misma terminal:

```bash
npm run db:migrate
# Opcional, solo si usas una base local desechable:
# npm run db:seed
node --env-file=.env ./node_modules/@nestjs/cli/bin/nest.js start --watch
```

Carga el `.env` antes de arrancar NestJS para que la validación inicial encuentre los valores de JWT. El seeder opcional agrega una categoría, productos de ejemplo y cuentas de prueba. Para entrar como administrador en una base desechable, consulta la cuenta de prueba en el [seeder de usuarios](backend/src/seeders/20261124000000-usuarios-demo.js); no uses esas cuentas en un entorno público. Sin datos de prueba, es normal ver el catálogo vacío. Para dar de alta al administrador del entorno de entrega, sigue el [procedimiento de aprovisionamiento inicial](docs/backend/HU-03-autenticacion-administrativa.md#aprovisionamiento-inicial-en-el-entorno-de-entrega).

### 2. Iniciar el frontend

En otra terminal, desde la raíz del repositorio:

```bash
cd frontend/frontend-app
npm ci
```

Crea `frontend/frontend-app/.env.local` con:

```dotenv
VITE_API_BASE_URL=http://localhost:3000/api
```

No actives `VITE_ECO_MODE=mock` para probar con la API real. Vite no configura un proxy; el navegador usa la URL de la variable anterior directamente. Luego ejecuta:

```bash
npm run dev -- --host localhost --port 5173 --strictPort
```

Si 5173 ya está ocupado y decides usar otro puerto, actualiza también `CORS_ORIGIN` del backend y reinicia ambos servicios cuando cambies su configuración.

### 3. Comprobar el flujo

1. Abre el [catálogo](http://localhost:5173/). Si cargaste los datos de prueba, abre una ficha activa y comprueba que el producto inactivo no aparece.
2. En [Acceso administrativo](http://localhost:5173/login), entra con una cuenta de administrador. En **Productos**, puedes crear uno y luego pulsar **Editar**. Cambia el nombre o el precio, guarda y recarga para verificar que se conservó. Si es un producto activo, el cambio también debe aparecer en el catálogo.
3. En una base de prueba, busca y filtra el catálogo, agrega un producto, confirma el pedido y comprueba la referencia que devuelve la aplicación. Entra como administrador, abre el pedido y verifica que la cancelación actualice su historial y devuelva el stock una sola vez. No hagas esta prueba con inventario o datos de clientes reales.
4. Si el catálogo no carga, comprueba primero [`GET /api/productos`](http://localhost:3000/api/productos). Con Swagger habilitado, puedes consultar los endpoints en [`/docs`](http://localhost:3000/docs).

## Documentación y seguimiento

- [Wiki de EcomPacific](https://github.com/brayanrodallega/EcomPacific/wiki): visión, requisitos, arquitectura, modelo de datos, cronograma y evidencias.
- [Documentos técnicos](docs/): [validación del detalle](docs/backend/HU-02-validacion-detalle.md), [autenticación administrativa](docs/backend/HU-03-autenticacion-administrativa.md) y [contrato de edición de productos](docs/backend/HU-05-consulta-y-edicion-productos.md).
- [Tablero de trabajo](https://github.com/users/brayanrodallega/projects/5/views/1): sprints y estado de historias y subtareas.
- [GitHub Issues](https://github.com/brayanrodallega/EcomPacific/issues): historias, tareas y criterios de aceptación.
- [Pull requests](https://github.com/brayanrodallega/EcomPacific/pulls): revisión e integración de cambios.

Consulta [LICENSE](LICENSE) para conocer las condiciones de uso.

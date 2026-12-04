# EcomPacific

EcomPacific es una tienda en línea con un catálogo público y un panel de administración. Esta guía corresponde a la rama `sprint-3`.

## Qué funciona en esta rama

| Historia | Flujo disponible |
| --- | --- |
| HU-01 · Catálogo | Ver productos activos, precios y disponibilidad sin iniciar sesión. |
| HU-02 · Detalle | Consultar la información de un producto activo; identificar si está agotado. |
| HU-03 · Acceso administrativo | Iniciar y cerrar sesión con una cuenta de administrador. |
| HU-04 · Creación de productos | Registrar un producto desde el panel, con sus existencias iniciales y su visibilidad. |
| HU-05 · Edición de productos | Abrir un producto activo o inactivo, editar sus datos comerciales y comprobar el cambio en el listado. La edición no cambia el inventario ni la visibilidad. |

El carrito y los pedidos todavía no forman parte del flujo disponible. Tampoco están implementadas como acciones independientes la activación o desactivación de productos existentes ni el ajuste de sus existencias. Crear un producto sí permite definir su estado y su stock inicial.

## Estructura y arquitectura

- [`frontend/frontend-app/`](frontend/frontend-app/): React, TypeScript y Vite. Las pantallas están en `src/pages/`, los componentes en `src/components/` y las llamadas a la API en `src/services/`.
- [`backend/`](backend/): API REST en NestJS con Sequelize. Los controladores reciben las solicitudes, los servicios aplican las reglas y los repositorios acceden a MySQL. Los módulos de productos y autenticación están en `src/modules/`.
- [`database/`](database/): [diagrama entidad–relación](database/ModeloER.jpeg), [modelo relacional](database/modelorelacional.jpeg) y [SQL de referencia](database/eccomercePacific.sql). Para una instalación nueva se usan las migraciones de `backend/src/migrations/`, no ese SQL.
- [`docs/`](docs/): contratos y notas técnicas de las historias. Para la edición, consulta el [contrato de HU-05](docs/HU-05-consulta-y-edicion-productos.md).

El navegador consume la API HTTP. Solo el backend se conecta a la base de datos.

## Ejecutar en local

Necesitas Git, Node.js 24 LTS con npm y MySQL 8 en ejecución. Usa una base local de desarrollo. Esta guía usa `localhost:3000` para la API y `localhost:5173` para el frontend; mantén el mismo host en la URL del navegador y en la configuración de CORS.

### 1. Preparar la base de datos y el backend

Desde la raíz del repositorio, en una terminal:

```bash
cd backend
npm install --package-lock=false
cp -n .env.example .env
```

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

Carga el `.env` antes de arrancar NestJS para que la validación inicial encuentre los valores de JWT. El seeder opcional agrega una categoría, productos de ejemplo y cuentas de prueba. Para entrar como administrador en una base desechable, consulta la cuenta de prueba en el [seeder de usuarios](backend/src/seeders/20261124000000-usuarios-demo.js); no uses esas cuentas en un entorno público. Sin datos de prueba, es normal ver el catálogo vacío.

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
3. Si el catálogo no carga, comprueba primero [`GET /api/productos`](http://localhost:3000/api/productos). Con Swagger habilitado, puedes consultar los endpoints en [`/docs`](http://localhost:3000/docs).

## Documentación y seguimiento

- [Wiki de EcomPacific](https://github.com/brayanrodallega/EcomPacific/wiki): visión, requisitos, cronograma y evidencias.
- [Tablero de trabajo](https://github.com/users/brayanrodallega/projects/5/views/1): sprints y estado de historias y subtareas.
- [Issues](https://github.com/brayanrodallega/EcomPacific/issues) y [pull requests](https://github.com/brayanrodallega/EcomPacific/pulls): criterios de aceptación y cambios integrados.

Consulta [LICENSE](LICENSE) para conocer las condiciones de uso.

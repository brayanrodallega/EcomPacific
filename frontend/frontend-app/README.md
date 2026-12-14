# EcoPacific: frontend

Interfaz web de EcoPacific, hecha con React 19, TypeScript, Vite y React Router. Consume la API REST de NestJS; el navegador no se conecta directamente a MySQL.

[Abrir demo](https://ecopacific-frontend.up.railway.app/) · [Guía general](../../README.md) · [Backend](../../backend/README.md) · [Railway](https://github.com/brayanrodallega/EcomPacific/wiki/Despliegue-en-Railway)

## Qué se puede hacer

- Buscar productos por nombre, filtrarlos por categoría y abrir la ficha para ver precio y disponibilidad.
- Agregar productos al carrito, revisar cambios de precio o stock y preparar un pedido para recoger y pagar en tienda. El carrito no reserva inventario.
- Con una cuenta administrativa, crear y editar productos, ajustar stock, controlar visibilidad y gestionar pedidos y sus estados.

## Ejecutar en local

Con Node.js 24 LTS, primero arranca el [backend](../../backend/README.md#ejecutar-en-local). Luego, desde la raíz del repositorio:

```bash
cd frontend/frontend-app
npm ci
```

Crea `.env.local` en este directorio:

```dotenv
VITE_API_BASE_URL=http://localhost:3000/api
```

Arranca Vite:

```bash
npm run dev -- --host localhost --port 5173 --strictPort
```

Abre [`http://localhost:5173`](http://localhost:5173). `CORS_ORIGIN` del backend debe coincidir con el origen del navegador. Usa `VITE_ECO_MODE=mock` solo para trabajar con datos simulados; ese modo no registra pedidos. Las variables `VITE_*` se publican en el navegador y no deben contener secretos.

## Navegación y verificación

| Ruta | Uso |
| --- | --- |
| `/`, `/productos/:id` | Catálogo y detalle del producto. |
| `/carrito` | Carrito y confirmación contraentrega. |
| `/login` | Acceso administrativo. |
| `/admin/productos` | Gestión del catálogo, stock y visibilidad. |
| `/admin/pedidos`, `/admin/pedidos/:id` | Listado, detalle e historial de pedidos administrativos. |

```bash
npm run lint
npm run build
```

`src/pages` contiene las pantallas, `src/components` los elementos reutilizables y `src/services` la comunicación con la API. El despliegue público en Railway toma el código de `main`. Para probar la creación y cancelación de pedidos, usa una base local de prueba y datos ficticios.

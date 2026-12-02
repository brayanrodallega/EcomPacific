# EcomPacific Web

Aplicación de tienda desarrollada con React, TypeScript, Vite y React Router. Vite 8 requiere Node.js `^20.19.0` o `>=22.12.0`.

## Funciones disponibles

- Catálogo y detalle de producto con contenido demostrativo local.
- Inicio de sesión en `/login`, restauración de sesión desde la cookie del backend y cierre de sesión.
- Ruta `/admin` protegida para roles `ADMIN` y `VENDEDOR`; presenta la sesión actual, pero todavía no tiene funciones de gestión.

El catálogo todavía no consume la API de productos. La integración del carrito, pedidos, CRUD y panel administrativo está pendiente.

## Desarrollo local

```powershell
npm install
npm run dev
```

Vite dirige `/api` a `http://localhost:3000` por defecto. Puedes copiar `.env.example` como `.env.local` y configurar `VITE_API_PROXY_TARGET` para otro destino. Si necesitas conectar directamente a otra URL de API, define `VITE_API_URL` con la URL base completa, incluido el prefijo `/api`.

El backend y una cuenta existente son necesarios para iniciar sesión. Las instrucciones de sesión están en [../../backend/docs/autenticacion.md](../../backend/docs/autenticacion.md).

## Scripts

| Comando | Función |
|---|---|
| `npm run dev` | Servidor local de Vite |
| `npm run build` | Verificación de TypeScript y compilación web |
| `npm run preview` | Vista local de la compilación |
| `npm run lint` | ESLint |

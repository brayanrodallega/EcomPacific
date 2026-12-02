# Inicio y cierre de sesión

## Endpoints

- `POST /api/auth/login`: recibe `{ "email": "...", "password": "..." }` y crea una cookie de sesión `HttpOnly`.
- `GET /api/auth/me`: devuelve el usuario de la sesión actual.
- `POST /api/auth/logout`: invalida el token en la base de datos y borra la cookie.

Las respuestas exitosas usan el formato estándar `{ success, data, timestamp, path }`. La contraseña debe estar almacenada con bcrypt en `usuarios.password`. Después de cinco intentos fallidos, la cuenta se bloquea durante 15 minutos.

## Configuración de una cuenta

1. Copia `.env.example` como `.env` y completa la conexión a MySQL.
2. Define `JWT_SECRET` y `JWT_REFRESH_SECRET` con valores aleatorios distintos de al menos 32 caracteres.
3. Crea una cuenta autorizada en `usuarios` con la contraseña cifrada con bcrypt y rol `ADMIN` o `VENDEDOR`.
4. Inicia el backend y el frontend. Vite dirige `/api` a `http://localhost:3000` por defecto; puedes cambiarlo con `VITE_API_PROXY_TARGET`.

La interfaz ofrece `/login` y restringe `/admin` a los roles `ADMIN` y `VENDEDOR`. La cookie usa `HttpOnly`, `SameSite=Lax` y `Secure` en producción.

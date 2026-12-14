# Base de datos de EcoPacific

| Carpeta | Contenido |
| --- | --- |
| [`modelos/`](modelos/) | [Diagrama entidad–relación](modelos/diagrama-entidad-relacion.jpeg) y [modelo relacional](modelos/modelo-relacional.jpeg) del diseño inicial. |
| [`esquema/`](esquema/) | [SQL del esquema inicial](esquema/esquema-inicial.sql). Es material de referencia, no una migración de la app. |
| [`qa/`](qa/) | Datos de prueba para la app actual: carga común de catálogo y guiones de HU-03 a HU-12. |
| [`qa/esquema-inicial/`](qa/esquema-inicial/) | Datos de HU-01 y HU-02, compatibles solo con el esquema inicial. |

## App actual

Instala el esquema con las [migraciones del backend](../backend/src/migrations/) siguiendo la [guía del proyecto](../README.md#ejecutar-en-local). Usa los SQL de QA solo en una base local desechable, según los requisitos de cada archivo. No ejecutes los scripts de esta carpeta en producción.

## Pruebas del esquema inicial

Para reproducir las primeras dos historias, usa MySQL 8 en una instancia de prueba separada. El SQL inicial crea una base llamada `e_commercePacific`. Ejecuta los archivos en este orden:

1. [`esquema-inicial.sql`](esquema/esquema-inicial.sql): crea las tablas y carga sus estados de referencia.
2. [`HU-01-datos-catalogo.sql`](qa/esquema-inicial/HU-01-datos-catalogo.sql): crea tres productos (activo con stock, activo agotado e inactivo), una categoría, un almacén e inventario. Ejecútalo una sola vez por base limpia.
3. [`HU-02-datos-detalle-producto.sql`](qa/esquema-inicial/HU-02-datos-detalle-producto.sql): completa campos faltantes de esos mismos productos y verifica los tres casos; no crea productos nuevos.

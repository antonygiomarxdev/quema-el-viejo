# REQ-5: La base en Astro y Cloudflare

Status: Accepted

## Summary

Se pide que la página se haga con Astro y corra en Cloudflare, con la base de datos D1 y sin cuentas de usuario. Conviene cambiar ahora, que casi no hay código. No cambia lo que hace el producto.

Last change: 2026-12-27, aceptada

## Quién la pidió y cuándo

Antony Giomar, quien mantiene el proyecto, el 27 de diciembre de 2026.

## Qué dijo

> creo que con cloudflare y astro basta y sobra, pero falta la parte de los usuarios y demás

Lo de los usuarios quedó resuelto en [PRODUCT](../PRODUCT.md): nadie crea cuenta.

## El problema detrás

La primera base usaba Vite y Hono por separado, y había que mantener a mano qué era archivo y qué era servidor.

## Evidencia

Con Astro, la portada y las páginas fijas salen como archivos, y las rutas de la API van en la misma carpeta que las páginas.

## Decisión

Aceptada el 27 de diciembre de 2026, por el camino corto. Las sesiones y el servicio de imágenes que trae el adaptador quedan apagados, porque el proyecto no los usa:

Short path: astro.config.ts
Short path: cloudflare.config.ts
Short path: src/dom.d.ts
Short path: src/layouts/Page.astro
Short path: src/pages/index.astro
Short path: src/pages/404.astro
Short path: src/pages/demo/pieces.astro
Short path: src/pages/demo/burn.astro
Short path: src/pages/demo/map.astro
Short path: src/pages/api/health.ts
Short path: src/pages/api/map.ts

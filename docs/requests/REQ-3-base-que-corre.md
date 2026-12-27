# REQ-3: Una base que corra al clonarla

Status: Accepted

## Summary

Se pide que el proyecto corra en la computadora de cualquiera apenas lo clone, para que cada quien trabaje en su parte sin esperar a los demás. Trae la página, el servidor y la base local, con dibujos de relleno y páginas de prueba. No decide cómo se ve ni qué hace el producto.

Last change: 2026-12-27, aceptada

## Quién la pidió y cuándo
Antony Giomar, quien mantiene el proyecto, el 27 de diciembre de 2026, junto con [REQ-2](REQ-2-proyecto-abierto.md).

## Qué dijo
> que ya quede el repo [...] como todo el setup armado

## El problema detrás
Dos personas no pueden avanzar a la vez en la quema y en el mapa si no hay dónde probar cada cosa.

## Evidencia
Hasta hoy no había código en el repo.

## Decisión
Aceptada el 27 de diciembre de 2026. Es base, sin comportamiento de producto, así que va por el camino corto:

Short path: datos-de-prueba/mapa.json
Short path: datos-de-prueba/viejo-familia.json
Short path: demo/mapa.html
Short path: demo/piezas.html
Short path: demo/quema.html
Short path: index.html
Short path: migraciones/0001_lugares.sql
Short path: src/contrato.ts
Short path: src/demo/mapa.ts
Short path: src/demo/piezas.ts
Short path: src/demo/quema.ts
Short path: src/estilo.css
Short path: src/inicio.ts
Short path: src/mapa/pintarMapa.ts
Short path: src/piezas/accesorio/relleno.svg
Short path: src/piezas/cabeza/relleno.svg
Short path: src/piezas/camisa/relleno.svg
Short path: src/piezas/pantalon/relleno.svg
Short path: src/piezas/sombrero/relleno.svg
Short path: src/quema/pintarQuema.ts
Short path: src/viejo.ts
Short path: worker/index.ts

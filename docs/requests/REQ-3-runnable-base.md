# REQ-3: Una base que corra al clonarla

Status: Accepted

## Summary

Se pide que el proyecto corra en la computadora de cualquiera apenas lo clone, para que cada quien trabaje en su parte sin esperar a los demás. Trae la página, el servidor y la base local, con dibujos de relleno y páginas de prueba. No decide cómo se ve ni qué hace el producto.

Last change: 2026-12-27, aceptada

## Quién la pidió y cuándo
Antony Giomar, quien mantiene el proyecto, el 27 de diciembre de 2026, junto con [REQ-2](REQ-2-open-source-project.md).

## Qué dijo
> que ya quede el repo [...] como todo el setup armado

## El problema detrás
Dos personas no pueden avanzar a la vez en la quema y en el mapa si no hay dónde probar cada cosa.

## Evidencia
Hasta hoy no había código en el repo.

## Decisión
Aceptada el 27 de diciembre de 2026. Es base, sin comportamiento de producto, así que va por el camino corto:

Short path: fixtures/map.json
Short path: fixtures/family-viejo.json
Short path: demo/map.html
Short path: demo/pieces.html
Short path: demo/burn.html
Short path: index.html
Short path: migrations/0001_places.sql
Short path: src/contract.ts
Short path: src/demo/map.ts
Short path: src/demo/pieces.ts
Short path: src/demo/burn.ts
Short path: src/styles.css
Short path: src/main.ts
Short path: src/map/drawMap.ts
Short path: src/pieces/accessory/placeholder.svg
Short path: src/pieces/head/placeholder.svg
Short path: src/pieces/shirt/placeholder.svg
Short path: src/pieces/pants/placeholder.svg
Short path: src/pieces/hat/placeholder.svg
Short path: src/burn/drawBurn.ts
Short path: src/viejo.ts
Short path: worker/index.ts

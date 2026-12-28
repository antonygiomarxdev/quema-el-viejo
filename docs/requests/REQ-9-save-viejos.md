# REQ-9: Que los viejos se guarden y se armen entre varios

Status: Accepted

## Summary

Se pide el motor de la página: que un viejo se guarde, tenga su link y lo armen varios antes de la medianoche. Son las tareas 17, 18 y 19 del repo, en ese orden.

Last change: 2026-12-27, aceptada

## Quién la pidió y cuándo

Antony Giomar, quien mantiene el proyecto, el 27 de diciembre de 2026.

## Qué dijo

> Vamos en orden de issues

## El problema detrás

La portada invita a armar un viejo, pero todavía no se guarda ninguno.

## Evidencia

Hasta hoy la base solo tenía los lugares del mapa.

## Decisión

Aceptada el 27 de diciembre de 2026, por el camino corto. Qué hace cada parte está en [PRODUCT](../PRODUCT.md), en los casos UC-1, UC-2, UC-3 y UC-7, y cómo se usa, en el [contrato](../contract.md):

Short path: migrations/0002_viejos.sql
Short path: migrations/0003_contributions.sql
Short path: migrations/0004_viejos_on_map.sql
Short path: src/el.ts
Short path: src/landing/comeBack.ts
Short path: src/middleware.ts
Short path: src/openDoll.ts
Short path: src/server/catalog.ts
Short path: src/server/contributions.ts
Short path: src/server/http.ts
Short path: src/server/keys.ts
Short path: src/server/limits.ts
Short path: src/server/links.ts
Short path: src/server/text.ts
Short path: src/server/viejos.ts
Short path: src/viejo-page/api.ts
Short path: src/viejo-page/app.ts
Short path: src/viejo-page/arrivals.ts
Short path: src/viejo-page/builder.css
Short path: src/viejo-page/builder.ts
Short path: src/viejo-page/care.ts
Short path: src/viejo-page/copyLink.ts
Short path: src/viejo-page/keys.ts
Short path: src/viejo-page/list.ts
Short path: src/viejo-page/main.ts
Short path: src/viejo-page/names.ts
Short path: src/viejo-page/new.ts
Short path: src/viejo-page/viejo.css
Short path: src/viejo-page/watch.ts
Short path: src/viejo-page/wishes.ts

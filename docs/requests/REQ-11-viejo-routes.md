# REQ-11: Las páginas y rutas de los viejos

Status: Accepted

## Summary

Completa [REQ-9](REQ-9-save-viejos.md): son las páginas y las rutas de las tareas 17, 18 y 19, que no cabían en su lista de archivos.

Last change: 2026-12-27, aceptada

## Quién la pidió y cuándo

Antony Giomar, quien mantiene el proyecto, el 27 de diciembre de 2026.

## Qué dijo

> Vamos en orden de issues

## El problema detrás

Sin sus archivos en la lista, Scriptorium frena cualquier cambio a estas páginas.

## Evidencia

El código ya está en `develop`, con los pull requests 31, 33 y 35.

## Decisión

Aceptada junto con REQ-9, por el camino corto. Cómo se usa cada ruta está en el [contrato](../contract.md#rutas):

Short path: src/pages/api/viejos/index.ts
Short path: src/pages/api/viejos/[id]/index.ts
Short path: src/pages/api/viejos/[id]/build-key.ts
Short path: src/pages/api/viejos/[id]/place.ts
Short path: src/pages/api/viejos/[id]/contributions/index.ts
Short path: src/pages/api/viejos/[id]/contributions/[n].ts
Short path: src/pages/new.astro
Short path: src/pages/v/[id].astro

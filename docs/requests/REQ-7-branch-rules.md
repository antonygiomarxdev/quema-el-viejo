# REQ-7: Reglas para aceptar cambios

Status: Accepted

## Summary

Se pide que nadie suba directo a `main`, que quien mantiene el proyecto revise cada pull request y que cada cambio diga en una línea qué cambia, con Changesets. El repo ya es público y va a llegar gente que no se conoce entre sí. Nada de esto frena a quien solo manda un dibujo.

Last change: 2026-12-27, aceptada

## Quién la pidió y cuándo

Antony Giomar, quien mantiene el proyecto, el 27 de diciembre de 2026.

## Qué dijo

> Lo que te diría yo es que nadie puede mergear a main, ni siquiera yo. El owner tiene que revisar los PR.

## El problema detrás

Con mucha gente a la vez, un cambio sin revisar puede tumbar la página la noche del 31.

## Evidencia

Hasta hoy, quien tenía permiso podía subir directo a `main`.

## Decisión

Aceptada el 27 de diciembre de 2026, por el camino corto. Las reglas de las ramas viven en los ajustes de GitHub; [cómo participar](../../CONTRIBUTING.md#cómo-se-acepta-un-cambio) las explica:

Short path: .github/workflows/tag.yml
Short path: .github/workflows/ci.yml
Short path: .github/workflows/title.yml
Short path: scripts/changelog.mjs
Short path: .changeset/changelog.mjs

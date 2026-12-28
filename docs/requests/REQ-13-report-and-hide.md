# REQ-13: Reportar y ocultar un viejo

Status: Accepted

## Summary

Se pide que cualquiera pueda reportar un viejo que tenga algo feo, y que quien cuida la página lo pueda ocultar en el momento, desde su teléfono. Importa porque ya entra gente desconocida, y todo lo que se escribe es libre.

Last change: 2026-12-28, aceptada

## Quién la pidió y cuándo

Antony Giomar, quien mantiene el proyecto, el 27 de diciembre de 2026.

## Qué dijo

> Dale, hacelo ya

> Asegúrate que nadie más que yo o algún mod que yo diga logre ocultarlo, eso es delicado

La primera fue la respuesta a si se hacía ya la forma de reportar y ocultar viejos, que es parte de la tarea 23.

## El problema detrás

El nombre, la frase, el cartel, las firmas y los deseos son texto libre. Si alguien ponía un insulto o los datos de una persona, solo lo podía quitar quien creó ese viejo.

## Evidencia

- La página ya es pública y la gente comparte sus links.
- La tarea 23 dice que esto no puede faltar la noche del 31.

## Decisión

Aceptada el 28 de diciembre de 2026, por el camino corto. Qué hace está en [PRODUCT](../PRODUCT.md), en UC-7, y cómo se usa, en el [contrato](../contract.md#reportar-y-ocultar):

Short path: migrations/0005_reports.sql
Short path: public/_headers
Short path: src/moderation/main.ts
Short path: src/moderation/moderation.css
Short path: src/pages/api/moderation/index.ts
Short path: src/pages/api/moderation/[id].ts
Short path: src/pages/api/viejos/[id]/reports.ts
Short path: src/pages/moderate.astro
Short path: src/reasons.ts
Short path: src/server/moderation.ts
Short path: src/viejo-page/eraseButton.ts
Short path: src/viejo-page/hidden.ts
Short path: src/viejo-page/report.ts

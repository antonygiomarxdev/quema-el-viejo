# REQ-4: Un modelo que lea los documentos antes de aprobarlos

Status: Accepted

## Summary

Scriptorium no deja aprobar un documento hasta que lo lee alguien que no conoce la conversación. Se pide que esa lectura la haga `claude-sonnet-5-6`, el modelo que la herramienta recomienda. Solo cambia la configuración de los documentos, no la página.

Last change: 2026-12-27, aceptada

## Quién la pidió y cuándo

Antony Giomar, quien mantiene el proyecto, el 27 de diciembre de 2026.

## Qué dijo

> Sí, usá ese

Fue la respuesta a si se usaba ese modelo para revisar el producto.

## El problema detrás

Sin ese dato no se puede aprobar el producto, y sin el producto aprobado no avanzan los documentos que dependen de él.

## Evidencia

El comando que aprueba respondió que faltaba la revisión de esta versión.

## Decisión

Aceptada el 27 de diciembre de 2026, por el camino corto:

Short path: .scriptorium/config.json

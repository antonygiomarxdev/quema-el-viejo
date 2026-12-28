# REQ-10: La misma hora en todos los teléfonos

Status: Accepted

## Summary

Se pide que la cuenta regresiva y la quema sigan la hora del servidor, para que todos los viejos revienten juntos aunque un teléfono tenga mal la hora. Es la tarea 3 del repo.

Last change: 2026-12-27, aceptada

## Quién la pidió y cuándo

Antony Giomar, quien mantiene el proyecto, el 27 de diciembre de 2026.

## Qué dijo

> Si

Respondía a la pregunta de si se tomaba ya la tarea 3, el reloj y la cuenta regresiva.

## El problema detrás

La cuenta usaba la hora de cada teléfono. Uno adelantado 7 minutos habría llegado a la medianoche 7 minutos antes que los demás.

## Evidencia

Con un teléfono simulado, adelantado 7 minutos, la portada marcaba 7 minutos menos que la hora real hasta que preguntó al servidor.

## Decisión

Aceptada el 27 de diciembre de 2026, por el camino corto. El principio está en [PRODUCT](../PRODUCT.md), "La medianoche es una sola", y cómo se usa, en el [contrato](../contract.md#la-hora):

Short path: src/clock.ts
Short path: src/pages/api/time.ts

# REQ-12: Una vista previa bonita al compartir

Status: Accepted

## Summary

Se pide que al pegar el link de un viejo en un chat salga una imagen de ese viejo, con su ropa, su cartel, su pólvora y los farolitos de sus deseos, y que la portada se encuentre en buscadores. Importa porque la gente llega por lo que otros comparten.

Last change: 2026-12-28, con los farolitos

## Quién la pidió y cuándo

Antony Giomar, quien mantiene el proyecto, el 27 de diciembre de 2026.

## Qué dijo

> lo más bonito es cuando ellos lo comparten

> que se les genere un bonito preview de sus viejos

> los bonitos deseos para el año nuevo de cada una de las personas

## El problema detrás

El link de un viejo salía en los chats solo con su nombre, y la portada les pedía a los buscadores que no la mostraran.

## Evidencia

- Ya hay gente que pide compartir el suyo.
- El plan gratis de Cloudflare da [10 ms de procesador por pedido](https://developers.cloudflare.com/workers/platform/limits/), que no alcanzan para el 3D.
- WhatsApp pide una imagen de [menos de 600 KB](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/).

## Decisión

Aceptada el 27 de diciembre de 2026, por el camino corto. Cómo se arma la imagen está en el [contrato](../contract.md#al-compartir-el-link):

Short path: scripts/card.mjs
Short path: scripts/photos.mjs
Short path: scripts/read-page.mjs
Short path: src/demo/card.ts
Short path: src/demo/cutLayers.ts
Short path: src/pages/demo/card.astro
Short path: src/pages/robots.txt.ts
Short path: src/pages/sitemap.xml.ts
Short path: src/pages/v/[id]/card.png.ts
Short path: src/server/card/card.json
Short path: src/server/card/index.ts
Short path: src/server/card/layers.ts
Short path: src/server/card/png.ts
Short path: src/server/card/sign.ts
Short path: src/server/preview.ts

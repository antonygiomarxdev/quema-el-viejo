# Cambios

Lo que cambia en cada versión, de la más nueva a la más vieja. Usa el formato de [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [0.5.0] - 2026-12-27

### Minor Changes

- You can now build your viejo from your phone: try each piece on, add gunpowder with a message and invite others with a link.
- People build a viejo together: everyone adds a piece or some gunpowder with a message, and everybody sees what is new.
- The viejo is now a ceramic figure like the ones people seat on the sidewalk, and it blows up at midnight. There are eight fireworks, with their Nicaraguan names.
- Every viejo is saved and has its own page, with its name, its phrase and the time left until it burns.
- The fireworks and the explosion use real recordings.
- The countdown shows the same time on every phone, even if a phone's clock is wrong.

### Patch Changes

- A single connection can no longer flood the site with viejos or contributions.

## [0.4.2] - 2026-12-27

### Arreglos

- Cada cambio trae su nota, y las versiones se arman solas con esas notas.

## [0.4.1] - 2026-12-27

### Agregado

- El producto suma el cartel del viejo, con hasta 34 letras.
- El README y la guía dicen cómo empezar desde un fork.

## [0.4.0] - 2026-12-27

### Agregado

- La portada, con el logo, la cuenta regresiva y el viejo en 3D. El texto y la cuenta salen sin esperar al 3D.
- El sistema de diseño y el prototipo, en `design/`.
- El mapa de Nicaragua con sus 17 lugares, y cómo revienta, en `/demo/map`.
- El contrato suma pelo, zapatos, cartel y color de la tela.

### Cambiado

- Las piezas del viejo son en 3D y viven en `design/doll.js`. `/demo/pieces` deja ponérselas al viejo.

### Quitado

- Los dibujos de relleno de `src/pieces/`.

## [0.3.0] - 2026-12-27

### Cambiado

- La base pasa a Astro en Cloudflare con D1. Lo fijo sale como archivos, y la API vive en `src/pages/api/`.
- Hace falta Node 22.23.4 o más nuevo.

### Agregado

- Página para las direcciones que no existen.
- El producto suma la frase libre, los mensajes que se abren a medianoche y los viejos en el mapa.

## [0.2.0] - 2026-12-27

### Cambiado

- Los nombres de archivos, carpetas, código, rutas, comandos y etiquetas pasan a inglés. El contenido sigue en español.
- `pnpm revisar` ahora es `pnpm check`, y `pnpm formato` es `pnpm format`.

### Agregado

- Licencia CC BY 4.0 para los dibujos, con el nombre de quien los hizo en `CREDITS.md`.

## [0.1.0] - 2026-12-27

### Agregado

- Base del proyecto: la página, el servidor y la base de datos corren en tu computadora con dos comandos.
- Páginas de prueba para las piezas, la quema y el mapa, con dibujos de relleno.
- Contrato entre piezas, mapa y servidor, con datos de prueba.
- Documentos del producto con Scriptorium.
- Guía para participar, código de conducta, política de seguridad y licencia MIT.

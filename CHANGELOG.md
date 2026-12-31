# Cambios

Lo que cambia en cada versión, de la más nueva a la más vieja. Usa el formato de [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [0.7.0] - 2026-12-31

### Minor Changes

- The page of a viejo burns him by itself, and he bursts right at midnight: the countdown takes over the sky for the last minute while everybody's gunpowder goes off with their name, then two seconds of dark and silence, the blast, the wishes one by one and the ashes. Whoever arrives late joins at the second it is, and it can be seen again. From two minutes before, nothing else can be added.
- The last minute is an event that everyone sees at the same second. The town of the 31st comes out of the dark, the lanterns of the wishes let go to write the count, each gunpowder makes the viejo grow until he is taller than the houses, and lanterns count down in the sky. Two seconds before midnight he swallows all the light and sound, and then he bursts and throws you up into the air, with the other viejos of the town going off below. Each wish goes up as a lantern, the last one closes the new year, and it dawns over the ashes. Mariposas join the gunpowder: they spin on the ground, take off and open two wings of light. The sound no longer breaks up on a phone.

## [0.6.0] - 2026-12-28

### Minor Changes

- Anyone can follow it without help: one button to invite your people, which copies the whole link and says how to paste it, every part of the viejo in sight, your name asked only once, and no codes on the screen. The first page also takes you back to your viejo.
- Let many more people in at once: an open page no longer asks the server every few seconds, only when you open it, come back to it or add something.
- The viejo is alive: he breathes, looks around, plays with his feet and nods off, and each tap gets a different answer. He greets whoever arrives, and he no longer flickers when tapped.
- Leave your wish for the new year with anything you add: the paper rolls up, turns into a lantern and rises over a street with its volcano, which gets warmer with every wish. They all open at midnight, and the picture of the link shows the same sky.
- When you come back, the viejo is as you last saw him, and what your people added since then lands on him one thing at a time.
- Anyone can report a viejo that has something ugly on it, in two taps. Whoever looks after the page sees the reports on their phone, and can hide him or bring him back. Only a phone that got permission can do it, and it stays written who did what.
- You can tell when someone adds something to your viejo: a notice says who and what, he reacts, and the gunpowder shows what it does. When you come back, it tells you what is new since your last visit.
- Sharing a viejo now shows a picture of him in the chat, with his clothes, his sign and his gunpowder, and tells how many messages are waiting for midnight. The landing can be found in search engines; the viejos can't.
- The volcano behind the viejo wakes up a bit more each night until the 31st: its smoke grows, the fire shows through, and the last two nights a thread of lava comes down.

### Patch Changes

- Show a still of the viejo while the 3D loads, with no bad frame on the way in, and keep the page still while he is turned.
- The link of a viejo opens in the browser instead of showing "page not found".
- The picture of a shared link keeps the logo, the viejo and the hour in the middle, where chats don't cut them. The one of the landing is a JPEG with three viejos.
- The viejo looks sharp and no longer freezes on phones: changing a piece only rebuilds that piece, the photos come ready, and when a phone can't keep up it loses sparks and reflections before resolution. A phone that had dropped to the lowest quality recovers by itself. Add `?fps` to the address to see the numbers.
- The shadows on the viejo no longer flicker while he turns or moves.

### Thanks

- [CrisNamendi21](https://github.com/CrisNamendi21), for the function that opens the share menu of the phone, or copies the link where there is none. The page will start using it in a later version ([#40](https://github.com/antonygiomarxdev/quema-el-viejo/pull/40)).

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

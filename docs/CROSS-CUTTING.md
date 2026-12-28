# Lo que toca a todo

Cada FRD responde fila por fila: aplica, y cómo, o "n/a" con su razón.

| ID | Concern | Rule | Check |
|---|---|---|---|
| CC-1 | Seguridad | Todo lo que llega del navegador se valida en el servidor; una pieza solo se acepta si está en el catálogo. Lo que escribe la gente sale como texto, nunca como código. Ninguna página corre código de otro sitio. Solo un teléfono con permiso puede ocultar un viejo. | `pnpm test` |
| CC-2 | Privacidad | No se guarda la dirección IP ni la ubicación; la IP solo se usa para frenar a quien manda demasiado en un minuto. El lugar es opcional y nunca es más fino que un departamento. El servidor no manda el texto de un mensaje antes de la medianoche, ni nombres, cartel o textos al mapa. La página de un viejo no sale en buscadores; la portada sí. Su link no se manda a otros sitios. De un reporte se guarda el motivo y la hora, nunca quién avisó. | `pnpm test` |
| CC-3 | Accesibilidad | Se usa con teclado y con lector de pantalla, y nada destella más de 3 veces por segundo. | |
| CC-4 | Idioma | Español de Nicaragua, con vos. Los textos viven en un solo archivo. | |
| CC-5 | Rendimiento | El texto y la cuenta regresiva salen sin esperar al 3D, una pieza tiene menos de 20 000 triángulos, y la quema va fluida en un Android modesto. | `pnpm test` |

# Diseño de Quemá el Viejo

Un solo viejo, al centro, de noche y sobre un fondo liso. De aquí salen los colores, la letra, el logo, la figura con sus piezas y un prototipo para probar cómo se siente la web.

La página usa de aquí `tokens.css`, `styles.css`, `logo.js`, `map-data.js` y todo `doll/`: lo que cambiés en esos archivos cambia la portada. El prototipo es una referencia: no guarda nada, y las cantidades del mapa son de ejemplo.

## Verlo

Se abre con cualquier servidor de archivos, desde la raíz del repo:

```bash
python3 -m http.server 4000 -d design
```

Después entrá a `http://localhost:4000`. Arriba están las pantallas: portada, armar, pólvora, mapa y las doce. En **Las doce** hay un botón para adelantar la medianoche.

## Qué hay

| Archivo | Qué trae |
|---|---|
| `tokens.css` | Colores y letras, de noche y de día. Todo lo demás los usa desde aquí |
| `styles.css` | Botones, cuenta regresiva y mapa de la página |
| `logo/` y `logo.js` | La tilde encendida, en SVG y en código |
| `map-data.js` | El contorno de Nicaragua y el centro de cada departamento |
| `doll.js` | La entrada: quien usa el muñeco importa de aquí |
| `doll/shapes.js` | Las formas básicas, los colores de tela y el acabado de cerámica |
| `doll/pieces.js` | Las piezas del viejo |
| `doll/powder.js` | La pólvora: nombre, forma, animación y sonido de cada una |
| `doll/effects.js` | Chispas, papel, paja, humo y luz |
| `doll/sound.js` | Los sonidos: cuál suena, qué tan fuerte y cuánto cambia |
| `sounds/` | Las grabaciones, en MP3 |
| `doll/scene.js` | Lo viste, lo alumbra y lo hace explotar |
| `doll/program.js` | A qué segundo pasa cada cosa en la quema |
| `doll/show.js` | Qué se ve en cada una |
| `doll/night.js` | La cámara, cuánto crece y qué escriben los faroles en cada segundo |
| `doll/street.js` | El pueblo del 31: casas, vecinos, volcán y los otros viejos |
| `doll/fire.js` | El fuego del reventón |
| `doll/lanterns.js` y `doll/count.js` | Los faroles, y dónde va cada uno para escribir un número |
| `doll/sky.js` | El cielo |
| `doll/random.js` | El azar que sale igual en todos los teléfonos |
| `doll/motion.js` | Lo que lo hace parecer vivo: cómo respira, a dónde mira y qué hace cuando lo tocan |
| `index.html`, `prototype.js` y `prototype.css` | El prototipo |

```mermaid
flowchart LR
    shapes["shapes.js"] --> powder["powder.js"] --> pieces["pieces.js"]
    shapes --> pieces
    pieces --> scene["scene.js"]
    motion["motion.js"] --> scene
    powder --> scene
    effects["effects.js"] --> scene
    show["show.js, night.js y el pueblo"] --> scene
    scene --> doll["doll.js"]
    sound["sound.js"] --> doll
    doll --> prototype["prototype.js"]
    doll --> page["La página"]
```

## Agregar una pieza

No hay modelos ni fotos que descargar: cada pieza es una función que devuelve formas. Copiá una parecida dentro de su parte en `PIECES`, en `doll/pieces.js`, y cambiale el nombre. Esta es una boina, dentro de `hat`:

```js
beret: ["Boina", (color) => [
  turned([[0, 0], [0.56, 0], [0.72, 0.1], [0.66, 0.24], [0.3, 0.32], [0, 0.33]], satin(color)),
  ball(0.05, satin(color), 0, 0.35, 0),
]],
```

| Función | Qué hace |
|---|---|
| `turned(perfil, acabado)` | Una pieza torneada: el perfil `[radio, altura]` gira alrededor del centro |
| `limb(puntos, grosores, acabado)` | Un tubo que cambia de grosor y termina redondo: mangas, bigotes, tiras |
| `ball(radio, acabado, x, y, z)` | Una bola, que se puede estirar |
| `satin(color)` y `gold()` | El acabado de cerámica, y el dorado de los detalles |
| `onBody(ángulo, altura, separación)` | Un punto sobre el cuerpo, para que la pieza se pegue sola |

Con el proyecto corriendo, `/demo/pieces` te deja ponérsela al viejo, y `pnpm test` revisa que cumpla el [contrato](../docs/contract.md).

### Las medidas

| Parte | Desde dónde se mide | Medidas |
|---|---|---|
| Camisa, pantalón, zapatos y casi todos los accesorios | El piso, al centro de la base | Hombros a 2.1 de alto; manos en `±0.74, 0.86, 0.74`; pies en `±0.91, 0.27, 1.64` |
| Cara y barba | El cuello | La cabeza tiene su centro a 0.58 de alto y 0.56 de radio; los ojos a 0.66 y los labios a 0.36 |
| Sombrero | Donde se apoya en la cabeza | Por dentro mide 0.58 de radio |

### Que se vea de la misma casa

- Pocas formas, redondas, como torneadas. Sin aristas filosas.
- Un solo color por pieza, con un detalle dorado fino si hace falta.
- Se reconoce en una foto de 64 píxeles.
- Sin caras de personas reales, marcas ni partidos.

## Agregar una pólvora

Copiá una entrada de `POWDER`, en `doll/powder.js`. Trae su nombre, su color, su forma, cuánto dura, qué hace y cómo suena. La pantalla, la foto y la medianoche la toman solas. Para el azar usá `random()` y no `Math.random()`: así todos ven lo mismo.

## La quema

`explode()` recorre las señales que arma `cuesOf()`, en `doll/show.js`: cada una es un segundo y lo que pasa en ese momento. El 0 es la medianoche.

```mermaid
flowchart LR
    A["-60: se apaga la luz y aparece el pueblo"] --> B["-56: cada pólvora lo hace crecer"]
    B --> C["-10: ya es más alto que las casas y los faroles cuentan"]
    C --> D["-2: se traga la luz y el sonido"]
    D --> E["0: revienta y la cámara sale volando"]
    E --> F["8: cada deseo es un farol"]
    F --> G["El último cierra el año, y amanece sobre las cenizas"]
```

- **Manda el reloj, no los cuadros.** Si el teléfono se atrasa, la escena da los pasos que faltan sin dibujarlos ni sonar. Quien llega tarde cae en el segundo que va.
- **Cada señal trae su propia semilla**, así no importa qué pasó antes ni a cuántos cuadros va cada teléfono.
- **En una tanda se dibujan 4 pólvoras como mucho.** Con 500 cuesta lo mismo que con 60.
- **Él no crece: se encoge el pueblo.** Así su ropa, su cartel y su pólvora quedan nítidos, y crece igual aunque tenga poca pólvora.
- **Un solo destello fuerte**, el del reventón. Lo que agregués no puede pasar de tres por segundo.
- **Con menos movimiento** en el teléfono, la cámara se queda quieta, nada tiembla y no hay destello.

Para verla en cualquier segundo, abrí `/demo/burn` con `pnpm dev`.

## Cambiar un sonido

Son grabaciones de pólvora de verdad. Para cambiar una:

1. Poné tu archivo en `sounds/`, con el nombre del sonido y su número: `burst-1.mp3`.
2. Si trae más tomas, numeralas y cambiá `takes` en `RECORDINGS`, en `doll/sound.js`. Suena una al azar.
3. Anotá en [CREDITS.md](../CREDITS.md) de quién es. Tiene que ser tuya, CC0 o CC BY.

Que empiece justo en el trueno, en mono y sin voces de nadie. Si no carga, suena uno hecho con código.

## Cómo se mueve

El movimiento está en `design/doll/motion.js`. No cambia su forma ni sus colores: solo mueve los grupos que arma `scene.js`.

```mermaid
flowchart LR
    A["Respira, parpadea y mira alrededor"] -->|cada 4 a 7 segundos| B["Hace algo por su cuenta: juega con los pies, cabecea de sueño, saluda, se ríe o muestra el cartel"]
    A -->|lo tocan| C["Contesta por turnos: se quita la gorra, salta, saluda, se ríe o muestra el cartel"]
    B --> A
    C --> A
```

Un gesto nuevo es una entrada en `GESTURES`, con cuántos segundos dura y dónde va cada cosa en cada momento. Después se agrega a `ANSWERS` si es para cuando lo tocan, o a `HABITS` si lo hace solo.

Si el teléfono pide menos movimiento, el viejo sigue respirando, pero no salta ni hace nada rápido, y no hace gestos por su cuenta. Con `?fps` se ve cuál de los dos está usando.

## En un teléfono modesto

Cuando los cuadros llegan tarde varias veces seguidas, el viejo baja un paso. Cuando el teléfono respira, vuelve a subir. El paso se recuerda solo mientras la pestaña está abierta.

| Paso | Qué quita | Puntos de dibujo por punto de pantalla |
|---|---|---|
| 0 | Nada | Hasta 2.5 |
| 1 | Chispas, y quieto la sombra se mueve menos seguido | Hasta 2.5 |
| 2 | Los reflejos, menos en lo dorado, y más chispas | Hasta 2 |
| 3 | Lo mismo, a 30 cuadros por segundo | Hasta 1.6 |

La nitidez es lo último que baja. Cuando solo respira y mira, el viejo va a 30 cuadros por segundo en todos los pasos, y a 60 cuando hace un gesto.

El cambio de paso no se nota: espera a que termine el gesto, y los reflejos se van apagando antes de quitarse. El lienzo cambia de tamaño justo antes de dibujar, porque al cambiarlo se borra.

Mientras el 3D carga, en su lugar hay una foto (`src/landing/Poster.astro`): el viejo de la portada, o la acera vacía en la página de cada viejo. El lienzo aparece encima cuando ya tiene su primer cuadro bueno, y nunca antes.

Al arrastrar de lado o en diagonal, el viejo gira y la página se queda quieta. Al arrastrar hacia arriba o hacia abajo, se mueve la página.

Cuando gira o hace un gesto, la sombra se calcula en cada cuadro. Con una de hace dos cuadros, los bordes parpadean.

`setDoll` solo arma lo que cambió. Por eso una pieza no puede depender de otra: si tu pieza se ve distinta según la gorra, no se va a enterar cuando la gorra cambie.

### Ver los números

Agregale `?fps` a la dirección de la portada o de un viejo, y salen sobre él los cuadros por segundo, cuántas veces se pegó, el paso, el movimiento y la resolución. Si la página se te pega, mandá una captura con esos números.

### Las fotos

Las fotos de la portada, las que esperan al 3D y las de cada pieza al escoger son archivos en `src/photos/`. Si cambiás cómo se ve el viejo o una pieza, tomalas otra vez:

```bash
pnpm dev
CHROME="/ruta/a/chrome" pnpm photos # en otra terminal
```

Una pieza nueva funciona sin su foto: mientras no la tenga, cada teléfono se la toma.

Nunca hay más de tres destellos fuertes por segundo, en ningún paso. Con menos movimiento, casi no hay ninguno.

## De dónde sale cada cosa

Las letras, el mapa y three.js son de otros, y están anotados en [CREDITS.md](../CREDITS.md). El logo y el viejo se hicieron para este proyecto y llevan la [licencia de los dibujos](../LICENSE-ART.md).

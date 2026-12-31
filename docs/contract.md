# Contrato

Si tu pieza cumple esto, encaja con las demás. Alcanza para trabajar por separado, sin servidor y sin esperar a nadie.

## Carpetas

| Carpeta | Qué hay |
|---|---|
| `src/burn/` | Las doce en la página de un viejo: la mecha, lo que se lee en cada momento, los mensajes y las cenizas |
| `src/map/` | Dibujo de Nicaragua y su animación |
| `src/landing/` | La portada: cuenta regresiva y el viejo en 3D |
| `src/clock.ts` | La hora corregida y la fase de un viejo |
| `design/` | Colores, letra, logo y el prototipo. La página los toma de aquí |
| `design/doll/` | El viejo en 3D: las piezas en `pieces.js`, la pólvora en `powder.js`, los sonidos en `sound.js` y los tiempos de la quema en `program.js` |
| `src/viejo-page/` | Lo que corre en la página de un viejo: la pantalla de armar, la lista de aportes y lo de quien lo creó |
| `src/moderation/` | Lo que corre en `/moderate`, donde se deciden los reportes |
| `src/server/` | Lo que solo corre en el servidor: llaves, textos y base |
| `src/server/card/` y `public/card/` | La imagen que sale al compartir: quien la junta, y las capas |
| `src/demo/` y `src/pages/demo/` | Páginas para probar cada parte por separado |
| `fixtures/` | Viejos y mapa inventados |
| `src/pages/` | Páginas y API: cada archivo es una dirección |
| `migrations/` | Cambios de la base, en orden |
| `tests/` | Lo que se revisa en cada pull request |

## Piezas

El viejo es una figura en 3D, y cada pieza es una función en `PIECES`, dentro de [`design/doll/pieces.js`](../design/doll/pieces.js). Devuelve formas de three.js ya puestas en su lugar.

| Parte | Qué es | Cuántas | Color a elegir |
|---|---|---|---|
| `face` | Cara | Una | |
| `hair` | Barba o bigote | Una | |
| `hat` | Sombrero | Una | Sí |
| `shirt` | Camisa | Una | Sí |
| `pants` | Pantalón | Una | Sí |
| `shoes` | Zapatos | Una | |
| `props` | Accesorios | Varias, sin repetir | |
| `sign` | El cartel, con hasta 34 letras | Uno | |
| `gunpowder` | Pólvora, de las que hay en `POWDER` | La que quieran; a la vista caben 16 | |

- El nombre de la pieza va en inglés y pegado, como `strawHat`. El que lee la gente va en español, de hasta 16 letras.
- Se arma con las formas y el acabado de `design/doll/shapes.js`. No carga modelos, fotos ni nada de otros sitios.
- Entra en el espacio del viejo: 1.8 unidades a cada lado y 3.6 de alto. Las medidas están en [`design/README.md`](../design/README.md#las-medidas).
- Tiene menos de 20 000 triángulos, para que un teléfono modesto pueda con todo.
- Si la parte lleva color, usa el que recibe la función. Los colores están en `CLOTH_COLORS`.
- `none` es la forma de no llevar nada. No se manda como aporte.

Las reglas se revisan solas con `pnpm test`, y `/demo/pieces` muestra cada pieza y te deja ponérsela al viejo.

A medianoche el viejo explota y cada pieza sale volando. Si la tuya tiene partes que deben volar por separado, como las dos mangas, marcalas con `chunk`.

## Pólvora

Cada una es una entrada en `POWDER`, dentro de [`design/doll/powder.js`](../design/doll/powder.js), con todo lo suyo.

| En el código | Cómo le dicen | Qué hace |
|---|---|---|
| `crackle` | Triquitraca | Muchos truenitos secos que saltan |
| `triangle` | Triángulo | Un solo trueno seco, con papelitos |
| `zigzag` | Cachiflín | Corre en zigzag por el piso |
| `fountain` | Volcán | Una fuente de chispas que sube y baja |
| `romanCandle` | Candela romana | Bolas de luz, una por una |
| `rocket` | Cohete | Sube con su vara y abre arriba |
| `strip` | Carga cerrada | Truena en cadena, cada vez más rápido, con uno grande al final |
| `bigBang` | Mata suegra | Una pausa, y un bombazo que sacude la pantalla |

Truenan de menor a mayor según su `weight`, y después revienta el viejo.

## La quema

El viejo revienta exactamente a las doce. `programOf()`, en [`design/doll/program.js`](../design/doll/program.js), dice qué pasa en cada segundo, antes y después de la medianoche. El 3D, los textos y las pruebas leen los mismos tiempos, y con la misma pólvora salen iguales en todos los teléfonos.

```mermaid
flowchart LR
    A["-2:00 Se enciende la mecha"] --> B["-1:00 Cuenta en el cielo y pólvora de todos"]
    B --> C["-0:10 Números gigantes"]
    C --> D["-0:02 Oscuro y en silencio"]
    D --> E["0:00 Revienta"]
    E --> F["+0:08 Los deseos forman el año"]
    F --> G["Amanece"]
    G --> H["Las cenizas"]
```

- **Dos minutos antes ya nadie le pone nada.** El servidor responde 409, y cada teléfono pide la lista final en un momento distinto de ese primer minuto. Así todos queman el mismo viejo, aunque la página lleve horas abierta.
- **Un minuto antes la página se hace a un lado.** Los farolitos de los deseos suben, se apaga la calle y aparece la del 31, en 3D. El contador de siempre, los botones y los avisos se esconden, y la cuenta pasa al cielo.
- **A nadie le falta su turno.** Toda la pólvora sale entre el segundo -56 y el -12. Si no cabe una por una, sale en 12 tandas.
- **La escena sigue un solo dato: los segundos que faltan para la medianoche**, con la hora corregida del servidor. `mountBurn()`, en `src/burn/director.ts`, se lo pasa a `explode()` como `clock`. Quien abre antes, a la mitad o tarde cae en el segundo que va.
- **Si la escena no sigue el reloj, la página la lleva de la mano.** Mientras `followsClock` no esté encendido en la escena, la página lanza cada pólvora en su turno y llama a `explode()` dos segundos antes, lo que tarda en reventar.
- **Los deseos se piden después de las doce**, cada teléfono en un momento distinto de los primeros 5 segundos. Si una respuesta falla, vuelve a pedir. Sin señal, el viejo revienta igual y los deseos se abren cuando vuelve.
- **Después quedan las cenizas**, con todos los deseos, quiénes lo armaron y un botón para verla otra vez.

Para verla sin esperar al 31, abrí `/demo/burn`.

## Tipos

Están en `src/contract.ts`:

```ts
export type Part =
  | "face" | "hair" | "hat" | "shirt" | "pants"
  | "shoes" | "props" | "sign" | "gunpowder";

export interface Contribution {
  n: number;
  author: string; // hasta 20 letras
  part: Part;
  piece: string; // nombre de la pieza; en el cartel, "sign"
  color?: string; // solo en sombrero, camisa y pantalón
  text?: string; // solo en el cartel, hasta 34 letras
  message?: string | null; // un deseo para el año nuevo, hasta 60 letras; no viene si no hay
}

export interface Viejo {
  id: string;
  name: string; // hasta 24 letras
  phrase: string | null; // hasta 100 letras
  burnsAt: number; // instante en UTC, en milisegundos
  contributions: Contribution[];
}

export interface MapPoint {
  id: number;
  name: string;
  burnsAt: number;
  gunpowder: number;
}

export interface MapFigure {
  pieces: Pick<Contribution, "part" | "piece" | "color">[];
}
```

`message` llega en `null` hasta que pasa `burnsAt`: el servidor no manda el texto antes, y así nadie lo lee mirando la respuesta. En su lugar, la página muestra un farolito. Puede venir con cualquier aporte, y si no hay deseo, el campo no viene. Quién decide cuándo se abre es una sola línea, en `findViejo`, de `src/server/viejos.ts`.

El cartel no es la frase. El cartel lo lleva puesto el viejo y lo aporta una persona; la frase la escribe quien crea el viejo. En el mapa no sale ninguno de los dos.

`toDoll`, en `src/viejo.ts`, convierte los aportes en el muñeco que entiende la escena 3D. Lo que nadie ha puesto sale con la ropa básica.

La medianoche de Nicaragua es `2027-01-01T06:00:00Z`, o sea `1798783200000`.

## Un viejo de ejemplo

Es `fixtures/family-viejo.json`:

```json
{
  "id": "example",
  "name": "Don Chepe",
  "phrase": "Que se lleve las deudas y los lunes",
  "burnsAt": 1798783200000,
  "contributions": [
    { "n": 1, "author": "Juan", "part": "face", "piece": "calm" },
    { "n": 2, "author": "Juan", "part": "hat", "piece": "strawHat", "color": "bone" },
    { "n": 3, "author": "María", "part": "shirt", "piece": "jacket", "color": "jade" },
    { "n": 4, "author": "Tía Lucía", "part": "pants", "piece": "solid", "color": "navy" },
    { "n": 5, "author": "Tía Lucía", "part": "shoes", "piece": "sneakers" },
    { "n": 6, "author": "Pedro", "part": "props", "piece": "glasses" },
    { "n": 7, "author": "Pedro", "part": "sign", "piece": "sign", "text": "Me voy debiendo" },
    { "n": 8, "author": "María", "part": "gunpowder", "piece": "crackle", "message": null },
    { "n": 9, "author": "Pedro", "part": "gunpowder", "piece": "strip", "message": null }
  ]
}
```

## Lugares del mapa

| Número | Lugar | Número | Lugar |
|---|---|---|---|
| 1 | Boaco | 10 | Managua |
| 2 | Carazo | 11 | Masaya |
| 3 | Chinandega | 12 | Matagalpa |
| 4 | Chontales | 13 | Nueva Segovia |
| 5 | Estelí | 14 | Río San Juan |
| 6 | Granada | 15 | Rivas |
| 7 | Jinotega | 16 | Costa Caribe Norte |
| 8 | León | 17 | Costa Caribe Sur |
| 9 | Madriz | | |

El mapa cuenta la pólvora de los viejos que salen en él. La suma la llevan unos disparadores de la base, cada vez que alguien mete pólvora o la quita, o cuando el viejo cambia de lugar.

`GET /api/map` responde así:

```json
[
  { "id": 8, "name": "León", "burnsAt": 1798783200000, "gunpowder": 340 },
  { "id": 10, "name": "Managua", "burnsAt": 1798783200000, "gunpowder": 2150 }
]
```

## Las llaves de un viejo

No hay cuentas: cada viejo tiene tres llaves, y cada una abre algo distinto. Son 22 letras al azar, que nadie adivina probando.

```mermaid
flowchart LR
    C["Alguien crea un viejo"] --> V["Link de ver"]
    C --> B["Link de armar"]
    C --> O["Código privado"]
    V --> V1["Mirar y esperar las doce"]
    B --> B1["Mirar, poner piezas y meter pólvora"]
    O --> O1["Quitar piezas, cambiar el link de armar y borrar el viejo"]
```

- **El link de ver es `/v/ID`**, y el de armar, `/v/ID#build=LLAVE`. El navegador no manda al servidor lo que va después de `#`, así que la llave no queda en ningún registro ni en la vista previa del chat.
- **Ninguna llave se muestra en la pantalla.** Quien crea el viejo las lleva guardadas en su teléfono, y lo que se copia siempre es un link completo.
- **El link privado es `/v/ID#owner=CÓDIGO&build=LLAVE`**, para seguir cuidando el viejo desde otro teléfono. La página comprueba el código, lo guarda y lo quita de la dirección apenas la lee, para que nadie lo comparta sin querer. Si ese teléfono ya tenía una llave de armar, se queda con la suya, porque el link puede ser viejo.
- **Un código suelto sigue sirviendo**, para quien lo guardó cuando la página lo mostraba.
- **Se entregan una sola vez**, al crear el viejo. La base guarda el SHA-256 de la llave de armar y del código privado: ni leyéndola se puede cambiar un viejo ajeno.
- **Para usarlas**, van en el encabezado `Authorization: Bearer LLAVE`, nunca en la dirección.

```mermaid
erDiagram
    viejos {
        text id PK "el link de ver"
        text name "hasta 24 letras"
        text phrase "hasta 100 letras, o nada"
        integer burns_at "el instante en que revienta"
        integer place_id FK "su lugar en el mapa, o nada"
        text build_key_hash "SHA-256 de la llave de armar"
        text owner_code_hash "SHA-256 del código privado"
        integer hidden_at "cuándo se ocultó, o nada"
    }
    contributions {
        integer n PK "no se repite nunca"
        text viejo_id FK
        text author "hasta 20 letras"
        text part "la parte del viejo"
        text piece "la pieza o la pólvora"
        text color "solo en sombrero, camisa y pantalón"
        text text "solo en el cartel"
        text message "un deseo, cerrado hasta la medianoche"
    }
    places {
        integer id PK "el de la lista de lugares"
        text name
        integer gunpowder "se cuenta sola"
    }
    reports {
        text viejo_id PK, FK
        text reason PK "el motivo"
        integer times "cuántas veces"
        integer last_at "la última vez"
    }
    moderators {
        text key_hash PK "SHA-256 de la llave de un teléfono"
        text name "de quién es, sin repetir"
    }
    decisions {
        integer n PK
        text viejo_id FK
        integer hidden "si lo ocultó o lo dejó a la vista"
        text moderator "el nombre del teléfono"
        integer decided_at "cuándo"
    }
    viejos ||--o{ reports : "puede recibir"
    viejos ||--o{ decisions : "quién decidió"
    viejos ||--o{ contributions : "es la suma de"
    places |o--o{ viejos : "si quien lo creó quiere"
```

## Rutas

Ya existen todas menos `GET /api/map/:id`, que es lo acordado para quien la construya.

| Ruta | Qué hace | Caché |
|---|---|---|
| `GET /v/:id` | Página del viejo | 60 s |
| `GET /v/:id/card.png` | La imagen de ese viejo, para la vista previa de su link | 1 día |
| `POST /api/viejos` | Crea un viejo con `{ name, phrase }` y responde un `CreatedViejo`, con sus llaves | No |
| `GET /api/viejos/:id` | Responde un `Viejo`, o un 304 vacío si quien pregunta ya tiene lo último | No, siempre pregunta |
| `POST /api/viejos/:id/contributions` | Con la llave de armar, agrega una pieza o pólvora, con su deseo si trae. Responde 409 si esa parte ya está puesta, desde dos minutos antes de la medianoche o si el viejo ya se quemó | No |
| `DELETE /api/viejos/:id/contributions/:n` | Con el código privado, quita una pieza | No |
| `POST /api/viejos/:id/build-key` | Con el código privado, cambia el link de armar y responde `{ buildUrl }`. El anterior deja de servir | No |
| `GET /api/viejos/:id/place` | Con el código privado, responde `{ placeId }`: su lugar en el mapa, o `null` | No |
| `PUT /api/viejos/:id/place` | Con el código privado, lo pone en un lugar con `{ placeId }`, o lo quita con `null` | No |
| `DELETE /api/viejos/:id` | Con el código privado, borra el viejo y todos sus aportes, aunque esté oculto | No |
| `POST /api/viejos/:id/reports` | Sin llave, reporta un viejo con `{ reason }`: `insult`, `person`, `sexual` u `other` | No |
| `GET /api/moderation` | Con la llave de un teléfono con permiso, responde un `Moderation`: los viejos reportados u ocultos, y las últimas decisiones | No |
| `PUT /api/moderation/:id` | Con esa misma llave, oculta un viejo con `{ hidden: true }`. Con `false` lo deja a la vista y borra sus reportes. Anota la decisión y la responde | No |
| `GET /api/map` | Responde una lista de `MapPoint` | 30 s |
| `GET /api/map/:id` | Responde una lista de `MapFigure`: solo los muñecos, sin cartel, de quienes aceptaron salir en ese lugar | 60 s |
| `GET /api/health` | Dice si el servidor está vivo | No |
| `GET /api/time` | Hora del servidor, en milisegundos | Nunca |

Un viejo recibe hasta 500 aportes, para que nadie lo tumbe. Desde una misma conexión se pueden crear 30 viejos, poner 120 aportes y mandar 20 reportes por minuto; después responde 429. Van holgados porque una casa entera, o mucha gente con el mismo operador, puede salir con la misma dirección.

Cuando algo falla, la respuesta es `{ "error": "..." }`, con el texto que va a leer la gente.

## Reportar y ocultar

```mermaid
sequenceDiagram
    actor V as Quien mira
    participant S as Servidor
    actor M as Quien cuida la página
    V->>S: Reportar este viejo: insulta
    S-->>V: Gracias por avisar
    Note over S: El viejo sigue a la vista
    M->>S: Abre /moderate en su teléfono
    S-->>M: Lo que dice el viejo, y por qué lo reportaron
    M->>S: Ocultar
    Note over S: Ya no sale en ningún lado
```

- **Un reporte no oculta nada.** Lo decide una persona, para que nadie tumbe el viejo de otra familia a punta de reportes. De cada motivo se guarda cuántas veces llegó, no quién avisó.
- **Oculto es como si no existiera.** `findViejo` no lo devuelve, así que no sale su página, su imagen ni su API, y el mapa deja de contar su pólvora. Las rutas responden 410, y las páginas que ya estaban abiertas se recargan solas la próxima vez que preguntan si hay algo nuevo.
- **Una consulta nueva que muestre viejos** tiene que pasar por `findViejo` o llevar `hidden_at IS NULL`.
- **Queda anotado** qué teléfono lo ocultó o lo dejó a la vista, y cuándo. Se ve en `/moderate`.
- **Quien lo creó solo puede borrarlo**, desde el teléfono donde lo armó. Lo demás espera a que vuelva a estar a la vista.
- **No borra nada.** Al volver a mostrarlo, sale igual que antes. Los chats que ya guardaron su vista previa la siguen mostrando: eso no lo controla la página.
- **Los deseos siguen cerrados hasta la medianoche**, también para quien decide.

Solo oculta un teléfono que esté en la tabla `moderators`. Ninguna ruta ni página escribe en esa tabla: hay que entrar a la cuenta de Cloudflare. Así se da el permiso:

```mermaid
flowchart LR
    A["El teléfono abre /moderate y crea su llave"] --> B["La guarda y no la muestra"]
    A --> C["Da un código: el SHA-256 de la llave"]
    C --> D["Quien publica la página lo anota en la base"]
    D --> E["Ese teléfono ya puede ocultar"]
```

Contra quien quiera ocultar un viejo sin permiso:

| Si prueba con | Recibe |
|---|---|
| Ninguna llave, una inventada, o las de un viejo suyo | 403, y el viejo sigue a la vista |
| El código de un teléfono con permiso | 403: el código no es la llave |
| Un teléfono al que le quitaron el permiso | 403 desde ese momento |
| Muchos reportes | Solo sube el número en `/moderate` |
| Meter `/moderate` dentro de otra página, o correr código ajeno en la nuestra | El navegador lo bloquea, por las cabeceras de `public/_headers` y `src/middleware.ts` |

El código no es secreto: con él no se puede sacar la llave ni entrar. Cómo se anota y cómo se quita está en la [guía](../CONTRIBUTING.md#dar-permiso-para-ocultar-viejos).

## Al compartir el link

Cada viejo tiene su propia imagen, de 1200 por 630, con lo que lleve puesto en ese momento. El servidor gratis de Cloudflare no puede con el 3D, así que trabaja como un álbum de recortes: el 3D se corta una sola vez en capas, y el servidor solo pega las que le tocan a cada quien.

```mermaid
flowchart LR
    subgraph U["Una vez, con pnpm card"]
        D["El viejo en 3D"] --> C["Una capa por pieza, con su color y qué tan cerca está"]
    end
    subgraph S["Cuando un chat pide la vista previa"]
        V["Los aportes del viejo"] --> P["Pega sus capas"]
        K["El cielo, según cuántos deseos tenga"] --> P
        P --> T["Escribe el cartel"]
        T --> I["card.png"]
    end
    C --> P
```

- **No se suben imágenes.** El servidor la arma con piezas del catálogo, así que nadie puede colar otra cosa en la vista previa.
- **Dice poco.** Lleva el nombre, el cartel, cuánta pólvora hay y cuántos deseos esperan. La frase y los deseos no salen, y la llave del link de armar nunca llega al servidor.
- **Lo importante va al centro.** WhatsApp a veces corta la imagen al cuadrado del medio, de 630 por 630. Ahí caben el logo, el viejo y la hora.
- **El cielo es el de su página.** `pnpm card` guarda la misma calle con 14 cantidades de farolitos, de 0 a 110, y sale la más alta que ya alcanzó: hasta 6 deseos, uno por uno. Las cantidades están en `SKIES`, de `src/server/card/layers.ts`.
- **Es quieta en todos los chats.** WhatsApp, Facebook y X solo muestran imágenes quietas.
- **Una pieza nueva** sirve sin su capa: la imagen sale sin ella hasta que alguien corra `pnpm card`. En `/demo/card` se ve cómo queda.

En buscadores solo salen la portada y `/new/`. Las páginas de los viejos llevan `noindex`, porque se llega a ellas solo con el link.

La portada y `/new/` comparten otra imagen, `public/share.jpg`. Es JPEG, el formato que toman todos los chats. También la guarda `pnpm card`.

WhatsApp guarda la vista previa de un link que ya vio. Para ver la nueva antes, se le agrega algo al final de la dirección, como `?v=2`.

## Armar entre varios

```mermaid
sequenceDiagram
    actor J as Juan
    participant S as Servidor
    actor M as María
    J->>S: Pongo el sombrero de paja
    S-->>J: Listo, es tuyo
    M->>S: Pongo una gorra
    S-->>M: 409, ya lo puso Juan
    M->>S: Meto pólvora
    S-->>M: Sumada
    J->>S: ¿Hay algo nuevo? (al volver a la página)
    S-->>J: La pólvora de María
```

## Lo que llegó mientras no estabas

El teléfono guarda un solo número: el del último aporte que mostró. Con eso arma al viejo como lo vio la última vez, y lo nuevo le cae encima.

```mermaid
flowchart LR
    A["Lo que responde el servidor"] --> B{"¿Su número es mayor que el guardado?"}
    B -->|"No"| C["Ya lo lleva puesto al abrir"]
    B -->|"Sí"| D["Cae sobre él, con su aviso"]
    D --> E["El teléfono guarda ese número"]
```

- **Hasta tres cosas caen una por una**, cada 3 segundos. Si son más, caen juntas con un solo aviso. Un toque las trae todas, y nada de esto impide poner algo.
- **La primera visita no trae novedades**, y tampoco si el teléfono no deja guardar: el viejo sale como está.
- **Con menos movimiento** en los ajustes del teléfono, sale completo y solo llega el aviso. Desde un minuto antes de la medianoche ya no cae nada.
- **Todo lo nuevo llega por `land()`**, en `src/viejo-page/arrivals.ts`. Para que caiga de otra manera, se cambia ahí.

## Cuánta gente aguanta

El plan gratis de Cloudflare da [100.000 pedidos](https://developers.cloudflare.com/workers/platform/limits/#daily-requests) y [5 millones de filas leídas](https://developers.cloudflare.com/d1/platform/pricing/) al día, entre todas las páginas de la cuenta. Al acabarse, ningún viejo abre hasta las 6 de la tarde de Nicaragua. Por eso la página no pregunta cada cierto tiempo, solo cuando pasa algo:

```mermaid
flowchart LR
    A["Abre la página"] --> P["Pregunta una vez"]
    B["Vuelve a la página, o le vuelve la señal"] --> P
    C["Pone o quita algo"] --> P
    D["Se enciende la mecha, y otra vez a las doce"] --> P
    P --> Q["Muestra lo nuevo y no pregunta más"]
```

- **Dos personas con la página abierta** no ven lo que pone la otra hasta salir y volver, o hasta poner algo.
- **Quien sale y vuelve en menos de 10 segundos** no vuelve a preguntar.
- **Si el servidor no contesta**, el viejo y la cuenta regresiva siguen en pantalla con lo último que llegó.

| Una persona | Pedidos | Filas, con 20 aportes |
|---|---|---|
| Abre un viejo y se queda lo que quiera | 3 | 44 |
| Cada vez que vuelve | 1 | 22 |
| Se queda para la quema | 2 más | 44 más |
| Abre la portada | 1 | 0 |

Son la página, la hora y la pregunta. Con mala señal la hora puede pedirse hasta 4 veces. Cada pregunta lee una fila por aporte y dos más, así que en viejos con más de unos 50 aportes se acaban primero las filas.

## La hora

El reloj de un teléfono puede estar mal, así que nadie usa `Date.now()` para saber si ya es medianoche. `src/clock.ts` le pregunta la hora al servidor y desde ahí cuenta solo.

```mermaid
sequenceDiagram
    participant T as Teléfono
    participant S as Servidor
    loop hasta 4 veces, o hasta que una tarde menos de 0,2 segundos
        T->>S: GET /api/time
        S-->>T: La hora, en milisegundos
    end
    Note over T: Se queda con la respuesta que menos tardó<br/>y le suma la mitad del viaje
    Note over T: Sigue contando solo, aunque muevan su reloj
    T->>S: Al recuperar la señal, o al volver si el teléfono durmió, pregunta otra vez
```

| Función | Qué hace |
|---|---|
| `keepInSync()` | Pone el reloj en hora y lo mantiene así. Espera el primer intento, que puede fallar |
| `now()` | La hora corregida. Si el servidor no ha respondido, la del teléfono |
| `whenInSync()` | Espera a que el reloj termine de ponerse en hora, por ejemplo después de que el teléfono estuvo bloqueado |
| `phase(burnsAt, now())` | `waiting`, `burning` durante 90 segundos, o `ashes` |

```ts
await keepInSync();
mountBurn({ main, scene, viejo, seconds: () => (now() - viejo.burnsAt) / 1000 });
```

- **Esperá `keepInSync()` antes de quemar.** Un teléfono adelantado reventaría el viejo antes de tiempo.
- **Preguntá la fase en cada cuadro**, sin un `setTimeout` hasta la medianoche: en una pestaña de fondo puede atrasarse hasta un minuto.
- **La fase puede volver a `waiting`** si el servidor responde tarde y corrige a un teléfono adelantado.

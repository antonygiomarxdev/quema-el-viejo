# Cómo participar

Gracias por meterle pólvora. Quedan pocos días, así que las reglas son pocas.

- [Tomar una tarea](#tomar-una-tarea)
- [Si no programás](#si-no-programás)
- [Correr el proyecto](#correr-el-proyecto)
- [Código en inglés, contenido en español](#código-en-inglés-contenido-en-español)
- [Ramas](#ramas)
- [Commits](#commits)
- [La nota de cambio](#la-nota-de-cambio)
- [Mandar tu parte](#mandar-tu-parte)
- [Cómo se acepta un cambio](#cómo-se-acepta-un-cambio)
- [Sacar una versión](#sacar-una-versión)
- [Publicar la página](#publicar-la-página)
- [Dar permiso para ocultar viejos](#dar-permiso-para-ocultar-viejos)
- [Reglas para todos](#reglas-para-todos)
- [Documentos del producto](#documentos-del-producto)

## Tomar una tarea

1. Elegí una sin dueño con la etiqueta `ready` y comentá "la tomo". Una por persona a la vez.
2. Si en 12 horas no hay un avance, la tarea queda libre otra vez. Avisar que no podés también ayuda.
3. Si algo no se entiende, preguntá en la misma tarea. La respuesta le sirve al siguiente.

Las tareas nuevas entran hasta el miércoles 30 a las 8 PM de Managua. Desde el mediodía del jueves 31 solo entran arreglos urgentes.

### Qué dicen las etiquetas

| Etiqueta | Qué te dice |
|---|---|
| `priority: critical` | Sin esto no hay noche del 31 |
| `priority: high` | Se nota mucho si falta |
| `priority: medium` | Mejora la noche, pero se puede vivir sin ella |
| `priority: low` | Puede esperar |
| `difficulty: easy`, `medium`, `hard` | Cuánto cuesta para quien ya conoce el tema |
| `type: ...` | De qué es: `code`, `design`, `art` (dibujo), `animation`, `copy` (textos), `sound` o `testing` |
| `ready` | No espera a nadie: se puede empezar ya |
| `in progress` | Alguien ya la está haciendo |
| `core` | La lleva quien mantiene el proyecto |
| `no code` | No hace falta saber código |
| `blocked: design system`, `blocked: other task` | Todavía no se puede terminar |

## Si no programás

Podés arrastrar tu archivo a un comentario de la tarea, y alguien lo pasa a su lugar y te pone en los créditos. Si es una pieza del viejo, mandá el dibujo de frente y, si podés, de lado, aunque sea a mano: alguien la pasa a 3D. También podés subirlo desde la página de GitHub, con **Add file**. En los dos casos aceptás la [licencia de los dibujos](LICENSE-ART.md).

## Correr el proyecto

Necesitás [Node](https://nodejs.org) 22.23.4 o más nuevo, y [pnpm](https://pnpm.io/es/installation). No hace falta una cuenta de Cloudflare.

```bash
git clone -b develop https://github.com/antonygiomarxdev/quema-el-viejo.git
cd quema-el-viejo
pnpm install
pnpm dev
```

Si vas a mandar cambios, hacé primero tu fork en GitHub, sin marcar **Copy the main branch only**, y cloná el tuyo.

La primera vez pregunta si aplica los cambios a la base local: respondé que sí. Después abrí `http://localhost:4321`. Cada parte tiene su página para probarla sola:

| Página | Para qué |
|---|---|
| `/demo/pieces` | Ver cada pieza y ponérsela al viejo |
| `/demo/photos` | Las fotos de la portada y de las piezas, que guarda `pnpm photos` |
| `/demo/card` | La imagen que sale al compartir un viejo. Las capas las guarda `pnpm card` |
| `/demo/burn` | Ensayar la quema con poca o mucha pólvora, y saltar a cualquier segundo |
| `/demo/map` | Probar el mapa con datos inventados |

### Dónde va cada cosa

La página está hecha con [Astro](https://docs.astro.build/es/getting-started/) y corre en Cloudflare, con una base D1.

- **Una página:** un archivo `.astro` en `src/pages/`. Se genera al construir y sale como archivo.
- **Una ruta de la API:** un archivo `.ts` en `src/pages/api/`, con `export const prerender = false`. La base se usa con `env.DB`, como en `src/pages/api/map.ts`.
- **Una página que se arma al pedirla:** igual, con `export const prerender = false`. Si no va dentro de `/v/` ni de `/api/`, agregá su dirección en `runWorkerFirst`, en `cloudflare.config.ts`. Si no, el navegador recibe la página de 404.
- **Un cambio en la base:** un archivo nuevo en `migrations/`, con el número que sigue. Los que ya están no se tocan.
- **Una pieza del viejo:** una función en `PIECES`, dentro de `design/doll/pieces.js`. Copiá una parecida y cambiala. En [`design/`](design/README.md) está cómo verla.
- **Lo que corre en el teléfono:** TypeScript en `src/`, y la página lo carga con un `<script>`.

Antes de mandar tu parte, corré `pnpm check`. Hace lo mismo que se revisa en el pull request. Si se queja del formato, `pnpm format` lo arregla solo.

Lo que cada pieza tiene que cumplir está en el [contrato](docs/contract.md).

## Código en inglés, contenido en español

El código y su historial van en inglés, como en casi todo proyecto abierto. Lo que lee la gente va en español.

| En inglés | En español |
|---|---|
| Archivos, carpetas y ramas: `src/map/drawMap.ts`, `feature/straw-hat` | Los textos de la página, también los de error |
| Código: funciones, variables, tipos, piezas como `strawHat`, clases de CSS, tablas y rutas | README, guías y documentos |
| Comentarios del código y nombres de las pruebas | Las tareas, y lo que contás en un pull request |
| Commits, títulos de los pull requests, notas de cambio y etiquetas | |

Si el inglés te cuesta, escribilo como te salga: en la revisión lo ajustamos entre todos.

`viejo` se queda igual en todos lados, también en el código: es el nombre de la costumbre y no tiene traducción. Estas son las palabras que más se repiten:

| En el código | Qué es |
|---|---|
| `piece`, `part` | La pieza, y la parte del viejo donde va |
| `face`, `hair`, `hat` | Cara, barba o bigote, y sombrero |
| `shirt`, `pants`, `shoes` | Camisa, pantalón y zapatos |
| `props`, `sign` | Accesorios y cartel |
| `gunpowder` | La pólvora |
| `contribution`, `author` | El aporte, y quién lo puso |
| `burn`, `burnsAt` | La quema, y el instante en que empieza |
| `phrase`, `place` | La frase, y el lugar del mapa |

## Ramas

Usamos Git Flow. Tu rama sale de `develop` y vuelve a `develop`.

```mermaid
flowchart LR
    F["feature/your-task"] --> D["develop"]
    D --> R["release/x.y.z"]
    R --> M["main: lo publicado"]
    M --> H["hotfix/urgent-fix"]
    H --> M
    M --> D
```

| Rama | Sale de | Vuelve a | Quién |
|---|---|---|---|
| `feature/<name>` | `develop` | `develop` | Cualquiera |
| `release/<x.y.z>` | `develop` | `main` y `develop` | Quien mantiene el proyecto |
| `hotfix/<name>` | `main` | `main` y `develop` | Quien mantiene el proyecto |

A `main` solo llegan `release/` y `hotfix/`. Cada llegada lleva su versión, como `v0.5.0`, y la etiqueta se crea sola.

## Commits

Usamos [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/), en inglés y en minúscula:

```text
feat(hat): add a straw hat
fix(map): draw the southern Caribbean coast
docs: explain how to try a drawing
```

| Tipo | Para qué |
|---|---|
| `feat` | Algo nuevo |
| `fix` | Un arreglo |
| `docs` | Documentos |
| `test` | Pruebas |
| `build`, `ci`, `chore` | Configuración |

Hacé commits pequeños, uno por idea, sin líneas de `Co-Authored-By` ni firmas de herramientas.

## La nota de cambio

Es un archivito que dice, en una línea, qué cambia para quien usa la página. Con esas notas se arma la lista de cambios de cada versión.

```bash
pnpm changeset
```

Pregunta de qué tamaño es el cambio y qué dice la nota. Escribila en inglés y para alguien que no programa, por ejemplo: "You can tap the map with your finger". Subí el archivo que aparece en `.changeset/` junto con tu cambio.

| Tamaño | Cuándo |
|---|---|
| `patch` | Un arreglo |
| `minor` | Algo nuevo |
| `major` | No se usa antes del 31 |

Hace falta si cambia algo que se ve o se usa. Para documentos, pruebas o configuración, no. Si solo mandás un dibujo, o esto te enreda, no lo hagás: la revisión te lo recuerda, pero no frena nada, y la nota la escribe quien revisa.

## Mandar tu parte

1. Hacé un fork y una rama `feature/<name>` desde `develop`.
2. Abrí el pull request contra `develop`, con una captura o un video corto si se ve en pantalla.
3. Escribí el título en inglés, como un commit: `feat(hat): add a straw hat`. Al aceptarlo, todo tu pull request queda como un solo commit con ese título.
4. Esperá la revisión. Si algo falla, el mensaje dice qué arreglar.

Si es tu primer aporte, las pruebas esperan a que quien mantiene el proyecto las deje correr. Es normal, no hiciste nada mal.

## Cómo se acepta un cambio

```mermaid
flowchart LR
    A["Tu pull request a develop"] --> B{"¿Pasan las pruebas?"}
    B -- No --> C["Arreglás y subís otra vez"] --> B
    B -- Sí --> D{"¿Lo aprueba quien mantiene el proyecto?"}
    D -- Pide algo --> C
    D -- Sí --> E["Entra a develop como un solo commit"]
```

- Nadie sube directo a `main` ni a `develop`, tampoco quien mantiene el proyecto. Todo entra por pull request.
- Las pruebas tienen que pasar, y los comentarios de la revisión tienen que quedar resueltos.
- Si subís algo después de la aprobación, hace falta aprobarlo otra vez.
- GitHub no deja que alguien apruebe su propio pull request. Por eso los de quien mantiene el proyecto entran sin una segunda persona, pero con las pruebas en verde.

## Sacar una versión

Esto lo hace quien mantiene el proyecto.

1. Sacá `release/<x.y.z>` de `develop` y corré `pnpm release:version`. Junta las notas en [CHANGELOG.md](CHANGELOG.md), sube el número de versión y borra las notas usadas.
2. Si el número que salió no es el de la rama, cambiale el nombre a la rama.
3. Abrí el pull request contra `main` y aceptalo con **Create a merge commit**. La etiqueta de la versión se crea sola.
4. Abrí otro de `main` a `develop`, también con **Create a merge commit**, para que las dos ramas sigan juntas.
5. [Publicá producción](#publicar-la-página).

Nada se publica en npm: Changesets aquí solo lleva la versión y la lista de cambios.

## Publicar la página

Hay dos páginas con el mismo código, y no comparten nada más:

| | Preview | Producción |
|---|---|---|
| **Para qué** | Mirar los cambios antes que la gente | La que usa la gente |
| **Dirección** | `quema-el-viejo-preview.antonygiomarx.dev` | [quema-el-viejo.antonygiomarx.dev](https://quema-el-viejo.antonygiomarx.dev) |
| **Sale de** | `develop`, o una rama que haya que probar | Solo `main` |
| **Se publica con** | `pnpm deploy:preview` | `pnpm deploy:production` |
| **Base de datos** | La suya, con viejos de prueba | La de los viejos de la gente |
| **Buscadores** | No sale | Salen la portada y `/new/` |
| **Medianoche** | La del 31, o en 3 minutos si tocás **Ensayar la medianoche** | Solo la del 31 |

La preview todavía no está creada en Cloudflare: falta su base.

```mermaid
flowchart LR
    PR["Tu pull request"] -->|"pruebas y revisión"| D["develop"]
    D -->|"pnpm deploy:preview"| P["Preview"]
    P --> T{"¿Se ve bien en un teléfono?"}
    T -- No --> PR
    T -- Sí --> R["release/x.y.z"]
    R --> M["main"]
    M -->|"pnpm deploy:production"| G["Producción"]
```

Publicar lo hace quien mantiene el proyecto, porque usa su cuenta de Cloudflare. Para ayudar no hace falta: `pnpm dev` y las pruebas usan una base en tu computadora y nunca tocan las publicadas.

1. Entrá a Cloudflare, solo la primera vez:

   ```bash
   pnpm exec cf auth login
   ```

2. Publicá la preview:

   ```bash
   git checkout develop && git pull
   pnpm install
   pnpm deploy:preview
   ```

3. Abrila en un teléfono. Se reconoce por la franja amarilla del borde izquierdo. Creá un viejo, entrá con sus dos links y, abajo, tocá **Que reviente en 3 minutos**.
4. Cuando esté bien, [sacá la versión](#sacar-una-versión) y publicá producción:

   ```bash
   git checkout main && git pull
   pnpm install
   pnpm deploy:production
   ```

Cada comando aplica los cambios que falten en su base, construye su página y la sube.

### Por qué una no puede pisar a la otra

- **Todo lo propio de cada página está en `sites.ts`:** su nombre en Cloudflare, su dirección, su base y sus límites. Una prueba revisa que no compartan nada.
- **Lo construido lleva anotado para cuál es.** Si no coincide con la que pediste, `cf` se detiene antes de subir.
- **Producción solo sale de `main`.** `pnpm deploy:production` se detiene en otra rama, con commits de más o con cambios sin guardar.
- **El ensayo de la medianoche no existe en producción.** Su ruta y su botón ni siquiera entran al construirla, y otra prueba lo revisa.

### Volver atrás

```mermaid
flowchart LR
    A["Algo salió mal en producción"] --> B["En Cloudflare: Deployments, la versión anterior, Rollback"]
    B --> C["La gente ya ve la de antes"]
    C --> D["Arreglo en hotfix/nombre, desde main"]
    D --> E["main, y de ahí a develop"]
    E --> F["pnpm deploy:production"]
```

- **Volver a la versión anterior** toma segundos y no toca los viejos de la gente. Está en el panel de Cloudflare, dentro de `quema-el-viejo`.
- **La base no vuelve atrás.** Por eso un archivo de `migrations/` solo agrega: la versión de antes tiene que seguir funcionando con la base nueva.
- **En la preview** alcanza con publicar otra vez la rama que estaba bien.

### Direcciones y claves

El `id` de cada base está en `sites.ts`. El de producción también está en `db:local`, dentro de `package.json`, y tiene que ser el mismo. No es una clave: sin la cuenta no abre nada. Las claves nunca van en el repo.

`workersDev: false` y `previewUrls: false`, en `cloudflare.config.ts`, apagan las otras direcciones que da Cloudflare, para que cada página tenga una sola.

Si querés publicar tu propia copia:

- **Base:** creá la tuya en D1 y poné su `id` en `sites.ts` y en `db:local`.
- **Dirección:** cambiá `domain` por uno que esté en tu cuenta. Si no tenés, borrá `domains` de `cloudflare.config.ts` y poné `workersDev: true`: Cloudflare te da una dirección gratis.

## Dar permiso para ocultar viejos

Los reportes se deciden en `/moderate`, desde un teléfono con permiso. Lo da solo quien mantiene el proyecto, con su cuenta de Cloudflare. No anotés un código si no sabés de quién es el teléfono:

1. En ese teléfono, abrí [quema-el-viejo.antonygiomarx.dev/moderate](https://quema-el-viejo.antonygiomarx.dev/moderate) y tocá **Copiar el código de este teléfono**. No es una clave, así que se puede mandar por un chat.
2. Anotalo en la base publicada, con un nombre que no se repita. Ese nombre queda en cada decisión:

   ```bash
   pnpm exec cf d1 query 0cd6e6e0-8ae7-4765-8013-5b14ccb993cd --sql "INSERT INTO moderators VALUES ('CODIGO', 'Teléfono de Antony')"
   ```

3. En el teléfono, tocá **Ya me dieron permiso**.

Si el teléfono se pierde, quitale el permiso con `DELETE FROM moderators WHERE name = 'Teléfono de Antony'`. Si se borran los datos del navegador, el teléfono hace una llave nueva y hay que anotar su código otra vez.

## Reglas para todos

- Sin personas reales, partidos, marcas ni personajes con dueño. El viejo es de todos.
- Mandá solo dibujos, textos y sonidos hechos por vos, o con licencia libre y anotados en [CREDITS.md](CREDITS.md).
- Nada de claves ni datos de personas en el repo.
- Los textos de la página van en español de Nicaragua, con vos.
- Tiene que andar bien en un Android modesto con datos móviles.
- Nada destella más de 3 veces por segundo, para no dañar a personas con epilepsia fotosensible.

Tus dibujos quedan con licencia [CC BY 4.0](LICENSE-ART.md): cualquiera los puede usar, pero tiene que nombrarte. Poné tu nombre en [CREDITS.md](CREDITS.md) al mandarlos. Todo lo demás queda con la [licencia MIT](LICENSE) del proyecto. También vale el [código de conducta](CODE_OF_CONDUCT.md).

### Cuidá tu nombre y tu correo

Lo que mandás queda público con el nombre y el correo que tengas en Git. Si no querés que se vean, usá el correo privado que te da GitHub en **Settings > Emails**.

## Documentos del producto

Qué construimos y por qué está en [`docs/`](docs/PRODUCT.md), organizado con [Scriptorium](https://github.com/antonygiomarxdev/scriptorium): primero se escribe el producto y después el código. Un documento en `Draft` todavía se puede discutir; solo quien mantiene el proyecto lo aprueba.

Para tomar una tarea no necesitás instalar nada de esto: la tarea y el contrato alcanzan. Si vas a cambiar un documento de `docs/`, la revisión del pull request te avisa si algo falta. Para correrla en tu computadora hace falta [Bun](https://bun.sh) y una copia de Scriptorium:

```bash
bun <scriptorium>/scripts/cli.ts lint .
bun <scriptorium>/scripts/cli.ts status .
```

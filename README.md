<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="design/logo/logo-horizontal.svg">
    <img src="design/logo/logo-horizontal-on-paper.svg" alt="Quemá el Viejo" width="420">
  </picture>
</h1>

**Armá tu año viejo, solo o con tu familia, y mírenlo reventar juntos a la medianoche del 31.**

[![Revisión](https://github.com/antonygiomarxdev/quema-el-viejo/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/antonygiomarxdev/quema-el-viejo/actions/workflows/ci.yml) [![Código: MIT](https://img.shields.io/badge/código-MIT-blue)](LICENSE) [![Dibujos: CC BY 4.0](https://img.shields.io/badge/dibujos-CC_BY_4.0-blue)](LICENSE-ART.md) [![Conventional Commits](https://img.shields.io/badge/commits-convencionales-orange)](https://www.conventionalcommits.org/es/v1.0.0/)

En Nicaragua el 31 se quema un muñeco con pólvora, el viejo, para despedir el año. Se arma entre varios: uno trae la camisa, otro el sombrero, y todos compran la pólvora. Esta es esa misma costumbre en una página web, para que también ponga su parte quien está lejos.

[Cómo funciona](#cómo-funciona) · [Quiero ayudar](#quiero-ayudar) · [Correrlo en tu computadora](#correrlo-en-tu-computadora) · [Cómo está hecho](#cómo-está-hecho) · [Preguntas](#preguntas)

> **Falta muy poco.** La página tiene que estar lista para la noche del 31 de diciembre de 2026. Ya se puede [crear un viejo](https://quema-el-viejo.antonygiomarx.dev) y armarlo entre varios, y todos ven la misma cuenta regresiva. Falta que reviente a la medianoche, y probarlo en muchos teléfonos.

## Cómo funciona

```mermaid
flowchart LR
    A["Uno crea el viejo"] --> B["Pasa el link de armar"]
    B --> C["Cada quien pone una pieza y mete pólvora"]
    C --> D["Cuenta regresiva"]
    D --> E["Medianoche: revienta en todos los teléfonos"]
    E --> F["Cenizas y mapa por departamento"]
```

1. **Inicio:** la cuenta regresiva y el botón para hacer tu viejo.
2. **Armar:** cara, pelo, sombrero, ropa, zapatos, accesorios, un cartel y pólvora. Se ve quién puso qué.
3. **La página del viejo:** el muñeco y cuánto falta.
4. **Quema y cenizas:** con más pólvora, la explosión es más grande.
5. **Mapa:** Nicaragua por departamento, solo con quien quiso salir.

No hace falta cuenta ni instalar nada. Lo que se escribe solo lo ve quien tiene el link.

## Quiero ayudar

Hay tareas para gente que dibuja, escribe, anima, programa o solo tiene un teléfono para probar.

1. Leé [cómo participar](CONTRIBUTING.md). Toma dos minutos.
2. Elegí una [tarea que se puede empezar ya](https://github.com/antonygiomarxdev/quema-el-viejo/issues?q=is%3Aissue+is%3Aopen+label%3Aready) y comentá "la tomo".

### Lo que más ayuda ahora

| Tarea | Prioridad | Dificultad | Para quien sabe | Para cuándo |
|---|---|---|---|---|
| [Probarlo en tu teléfono](https://github.com/antonygiomarxdev/quema-el-viejo/issues/22) | Alta | Fácil | Nada en especial | Miércoles 30 |

La página ya está en [quema-el-viejo.antonygiomarx.dev](https://quema-el-viejo.antonygiomarx.dev), y casi todo se probó solo en una computadora.

### Se puede empezar ya

| Tarea | Prioridad | Dificultad | Para quien sabe | Para cuándo |
|---|---|---|---|---|
| [Los textos de la página](https://github.com/antonygiomarxdev/quema-el-viejo/issues/7) | Alta | Fácil | Escribir | Martes 29 |
| [La pantalla de cenizas](https://github.com/antonygiomarxdev/quema-el-viejo/issues/16) | Alta | Media | HTML, CSS y TypeScript | Martes 29 |
| [Guion de la prueba de carga](https://github.com/antonygiomarxdev/quema-el-viejo/issues/9) | Alta | Media | k6 o algo parecido | Miércoles 30 |
| [El mapa por departamento](https://github.com/antonygiomarxdev/quema-el-viejo/issues/5) | Media | Media | SVG | Martes 29 |
| [El mapa revienta a medianoche](https://github.com/antonygiomarxdev/quema-el-viejo/issues/20) | Media | Media | Canvas o animación | Miércoles 30 |
| [Que lo pueda usar cualquiera](https://github.com/antonygiomarxdev/quema-el-viejo/issues/21) | Media | Media | Accesibilidad web | Miércoles 30 |
| [Grabar pólvora de aquí](https://github.com/antonygiomarxdev/quema-el-viejo/issues/8) | Baja | Media | Grabar con un teléfono | Miércoles 30 |

### Piezas para el viejo

El viejo ya está en 3D, así que podés empezar. Si dibujás, mandá tu dibujo en la tarea y alguien lo pasa a 3D.

| Tarea | Prioridad | Dificultad | Para cuándo |
|---|---|---|---|
| [5 caras](https://github.com/antonygiomarxdev/quema-el-viejo/issues/10), [5 sombreros](https://github.com/antonygiomarxdev/quema-el-viejo/issues/11) y [5 camisas](https://github.com/antonygiomarxdev/quema-el-viejo/issues/12) | Alta | Media | Lunes 28 |
| [4 pantalones y zapatos](https://github.com/antonygiomarxdev/quema-el-viejo/issues/13) | Alta | Media | Martes 29 |
| [6 accesorios](https://github.com/antonygiomarxdev/quema-el-viejo/issues/14) | Media | Media | Martes 29 |

### Ya tienen dueño

Estas no hace falta tomarlas.

| Tarea | Cómo va |
|---|---|
| [La explosión a medianoche](https://github.com/antonygiomarxdev/quema-el-viejo/issues/4) y [las mariposas](https://github.com/antonygiomarxdev/quema-el-viejo/issues/48), la pólvora que falta | En camino |
| [Crear un viejo](https://github.com/antonygiomarxdev/quema-el-viejo/issues/17), [armarlo en grupo](https://github.com/antonygiomarxdev/quema-el-viejo/issues/18) y [la pantalla para armarlo](https://github.com/antonygiomarxdev/quema-el-viejo/issues/19) | Publicado. Falta probarlo en teléfonos |
| [Botón de compartir](https://github.com/antonygiomarxdev/quema-el-viejo/issues/6) | En revisión |
| [La vista previa al compartir el link](https://github.com/antonygiomarxdev/quema-el-viejo/issues/15) | En camino |

Todas, con su prioridad y su dificultad, están en [las tareas del repo](https://github.com/antonygiomarxdev/quema-el-viejo/issues). Las que dicen `core` las lleva quien mantiene el proyecto.

## Correrlo en tu computadora

Necesitás [Node](https://nodejs.org) 22.23.4 o más nuevo y [pnpm](https://pnpm.io/es/installation). No hace falta una cuenta de Cloudflare.

```bash
git clone -b develop https://github.com/antonygiomarxdev/quema-el-viejo.git
cd quema-el-viejo
pnpm install
pnpm dev
```

La primera vez pregunta si aplica los cambios a la base local: respondé que sí. Después abrí `http://localhost:4321`.

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Levanta la página, el servidor y una base local |
| `pnpm test` | Revisa las piezas, los datos y el servidor |
| `pnpm check` | Todo lo que se revisa en un pull request |
| `pnpm format` | Arregla el formato solo |
| `pnpm changeset` | Escribe la nota de cambio de lo que hiciste |

Si vas a mandar cambios, cloná tu fork en vez de este repo. [Ahí te decimos cómo](CONTRIBUTING.md#mandar-tu-parte).

Para trabajar en una sola parte están `/demo/pieces`, `/demo/burn` y `/demo/map`. Si algo va lento, agregale `?fps` a la dirección y salen los números.

## Cómo está hecho

A medianoche el servidor no avisa a nadie. Cada teléfono corrige su hora con la del servidor al abrir la página, y revienta solo. Es como un concierto sin director: todos tocan por su cuenta, pero antes afinan con la misma nota.

```mermaid
flowchart TB
    subgraph T["Teléfono"]
        P["Página: Astro y TypeScript"]
        D["El viejo en 3D: three.js, llega después del texto"]
    end
    subgraph C["Cloudflare"]
        E["Archivos estáticos: portada, 3D y mapa"]
        W["Astro en un Worker: página del viejo y API"]
        B[("Base D1")]
    end
    P --> D
    P --> E
    P --> W
    W --> B
```

La portada y las páginas fijas se generan una sola vez y salen como archivos, que no gastan la cuota del servidor. Solo la página de cada viejo y la API se arman al pedirlas. No hay cuentas: el teléfono de quien crea un viejo guarda sus llaves, y los demás entran con el link de armar o el de ver.

| Carpeta | Qué hay |
|---|---|
| `src/` | La página, la quema y el mapa |
| `design/` | [El sistema de diseño](design/README.md): colores, letra, logo, el viejo en 3D con sus piezas y un prototipo |
| `src/pages/` | Cada archivo es una dirección; las de `api/` son el servidor |
| `migrations/` | Los cambios de la base |
| `fixtures/` | Un viejo y un mapa inventados |
| `docs/` | [El producto](docs/PRODUCT.md), [las decisiones](docs/DECISIONS.md) y [el contrato](docs/contract.md) entre las piezas |

Los documentos están organizados con [Scriptorium](https://github.com/antonygiomarxdev/scriptorium): primero se escribe qué hace el producto, y después el código.

## Preguntas

**¿Por qué solo Nicaragua?** Porque quedan pocos días y es mejor que salga bien en un lugar. Otros países, cada uno a su medianoche, vienen después.

**¿Puedo hacer el viejo de un político o de alguien que conozco?** Con las piezas no: no hay personas reales, partidos ni marcas.

**¿Qué se sabe de mí si salgo en el mapa?** Solo el departamento que elegiste. No se pide permiso de ubicación.

**¿Y si llego tarde?** Si va a la mitad, la ves desde ahí. Si ya pasó, ves las cenizas y la podés repetir.

## Licencia

El código va con [MIT](LICENSE) y los dibujos con [CC BY 4.0](LICENSE-ART.md), para que siempre se nombre a quien los hizo. Los nombres están en [CREDITS.md](CREDITS.md).

# Quemá el Viejo

Armá tu año viejo con tu familia, desde el teléfono de cada quien, y mírenlo reventar juntos a la medianoche del 31 de diciembre.

En Nicaragua el 31 se quema un muñeco con pólvora, el viejo, para despedir el año. Mucha gente lo arma en grupo: uno trae la camisa, otro el sombrero, y entre todos compran la pólvora. Esta es esa misma idea, en una página web.

## Cómo funciona

```mermaid
flowchart LR
    A["Uno crea el viejo"] --> B["Pasa el link de armar"]
    B --> C["Cada quien pone una pieza<br/>y mete pólvora"]
    C --> D["Cuenta regresiva"]
    D --> E["Medianoche:<br/>revienta en todos los teléfonos"]
    E --> F["Cenizas y mapa<br/>por departamento"]
```

Son cinco pantallas:

1. **Inicio:** la cuenta regresiva y el botón para hacer tu viejo.
2. **Armar:** cabeza, camisa, pantalón, sombrero, accesorios y pólvora. Solo o en grupo.
3. **La página del viejo:** el muñeco, quién puso qué y cuánto falta.
4. **Quema y cenizas:** a medianoche explota, y con más pólvora la explosión es más grande.
5. **Mapa:** Nicaragua por departamento, solo con quien quiso salir.

Este año es solo Nicaragua. Otros países, cada uno a su medianoche, quedan para después.

## Quiero ayudar

Hay tareas para gente que dibuja, escribe, anima, programa o solo tiene un teléfono para probar.

1. Leé [cómo participar](CONTRIBUTING.md). Toma dos minutos.
2. Elegí una tarea de la lista y comentá en ella "la tomo".

La guía visual va primero, porque las piezas tienen que verse como un solo muñeco. Mientras tanto ya se puede avanzar en otras.

```mermaid
flowchart TB
    G["Guía visual (1)"] --> D["Piezas del viejo (10 a 14)"]
    G --> L["Imagen del link (15) y cenizas (16)"]
    B["Base y reloj (2, 3)"] --> N["Crear, armar en grupo y editor (17, 18, 19)"]
    D --> N
    Y["Se puede empezar ya:<br/>explosión, mapa, compartir,<br/>textos, sonido y carga (4 a 9)"] --> P["Pruebas (21, 22)"]
    N --> P
    P --> S["Salir al público (23)"]
    S --> E["Ensayo general (24)"]
```

### Se puede empezar ya

| Tarea | Para quien sabe | Para cuándo |
|---|---|---|
| [La explosión](../../issues/4) | Canvas o animación | Martes 29 |
| [El mapa de Nicaragua por departamento](../../issues/5) | SVG y algo de TypeScript | Martes 29 |
| [Botón de compartir](../../issues/6) | TypeScript, buena primera tarea | Lunes 28 |
| [Los textos de la página](../../issues/7) | Escribir | Martes 29 |
| [El sonido de la pólvora](../../issues/8) | Audio, o buscar bien | Miércoles 30 |
| [Guion de la prueba de carga](../../issues/9) | k6 o algo parecido | Miércoles 30 |

### Esperan la [guía visual](../../issues/1)

| Tarea | Para quien sabe | Para cuándo |
|---|---|---|
| [5 cabezas](../../issues/10) | Dibujo vectorial | Lunes 28 |
| [5 sombreros](../../issues/11) | Dibujo vectorial | Lunes 28 |
| [5 camisas](../../issues/12) | Dibujo vectorial | Lunes 28 |
| [4 pantalones con zapatos](../../issues/13) | Dibujo vectorial | Martes 29 |
| [6 accesorios](../../issues/14) | Dibujo vectorial | Martes 29 |
| [La imagen que sale al compartir el link](../../issues/15) | Diseño | Lunes 28 |
| [La pantalla de cenizas](../../issues/16) | HTML y CSS | Martes 29 |

### Esperan otra tarea

| Tarea | Espera a | Para cuándo |
|---|---|---|
| [El mapa revienta a medianoche](../../issues/20) | [El mapa](../../issues/5) | Miércoles 30 |
| [Que lo pueda usar cualquiera](../../issues/21) | [El editor](../../issues/19) | Miércoles 30 |
| [Probarlo en tu teléfono](../../issues/22) | [El editor](../../issues/19) | Miércoles 30 |

### Después del 31

[Que los colores sigan la hora del día en tu teléfono](../../issues/25). La primera versión sale solo de noche, así que esta puede esperar.

Las tareas con la etiqueta `núcleo` son el camino crítico y las lleva quien mantiene el proyecto.

## Con qué está hecho

TypeScript y Vite en el navegador, y un Worker de Cloudflare con Hono y la base D1. A medianoche el servidor no avisa a nadie: cada teléfono corrige su hora con la del servidor al abrir la página, y revienta solo.

Todavía no hay código. La primera entrega es la [base del proyecto](../../issues/2).

## Licencia

Por definir.

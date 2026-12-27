# Contrato

Si tu pieza cumple esto, encaja con las demás. Alcanza para trabajar por separado, sin servidor y sin esperar a nadie.

## Carpetas

| Carpeta | Qué hay |
|---|---|
| `src/pieces/<part>/` | Un SVG por pieza |
| `src/burn/` | Explosión, cenizas y sonido |
| `src/map/` | Dibujo de Nicaragua y su animación |
| `src/demo/` y `src/pages/demo/` | Páginas para probar cada parte por separado |
| `fixtures/` | Viejos y mapa inventados |
| `src/pages/` | Páginas y API: cada archivo es una dirección |
| `migrations/` | Cambios de la base, en orden |
| `tests/` | Lo que se revisa en cada pull request |

## Piezas dibujadas

- SVG con `viewBox="0 0 400 600"`, dibujado en su sitio sobre la silueta de `src/pieces/template.svg`. La silueta llega con la guía visual; mientras tanto, los archivos `placeholder.svg` marcan dónde va cada parte.
- Todo lo que no es la pieza queda transparente.
- Menos de 20 KB, sin texto, sin imágenes incrustadas y sin código.
- El archivo se llama como la pieza, en inglés, en minúsculas y con guiones: `src/pieces/hat/straw.svg`.

Las piezas se apilan en este orden, de atrás hacia adelante: pantalón (`pants`), camisa (`shirt`), cabeza (`head`), sombrero (`hat`) y accesorios (`accessory`).

Las reglas se revisan solas con `pnpm test`, y `/demo/pieces` muestra cada dibujo puesto sobre el viejo.

## Tipos

Están en `src/contract.ts`:

```ts
export type Part =
  | "head" | "hat" | "shirt" | "pants" | "accessory" | "gunpowder";

export interface Contribution {
  n: number;
  author: string; // hasta 20 letras
  part: Part;
  piece: string; // nombre del archivo, sin .svg
  message?: string | null; // solo con pólvora, hasta 60 letras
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
  pieces: Pick<Contribution, "part" | "piece">[];
}
```

`message` llega en `null` hasta que pasa `burnsAt`: el servidor no manda el texto antes, y así nadie lo lee mirando la respuesta. En su lugar, la página dice que hay un mensaje guardado.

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
    { "n": 1, "author": "Juan", "part": "head", "piece": "placeholder" },
    { "n": 2, "author": "Juan", "part": "hat", "piece": "placeholder" },
    { "n": 3, "author": "María", "part": "shirt", "piece": "placeholder" },
    { "n": 4, "author": "Tía Lucía", "part": "pants", "piece": "placeholder" },
    { "n": 5, "author": "Pedro", "part": "accessory", "piece": "placeholder" },
    { "n": 6, "author": "María", "part": "gunpowder", "piece": "firecracker" },
    { "n": 7, "author": "Pedro", "part": "gunpowder", "piece": "firecracker" }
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

`GET /api/map` responde así:

```json
[
  { "id": 8, "name": "León", "burnsAt": 1798783200000, "gunpowder": 340 },
  { "id": 10, "name": "Managua", "burnsAt": 1798783200000, "gunpowder": 2150 }
]
```

## Rutas

Hoy existen `GET /api/map` y `GET /api/health`. Las demás son lo acordado para quien las construya.

| Ruta | Qué hace | Caché |
|---|---|---|
| `GET /v/:id` | Página del viejo | 60 s |
| `POST /api/viejos` | Crea un viejo | No |
| `GET /api/viejos/:id` | Responde un `Viejo` | 5 s |
| `POST /api/viejos/:id/contributions` | Agrega pieza o pólvora, con su mensaje; responde 409 si esa parte ya está puesta | No |
| `DELETE /api/viejos/:id/contributions/:n` | Quien lo creó quita una pieza | No |
| `DELETE /api/viejos/:id` | Borra el viejo con el código privado | No |
| `GET /api/map` | Responde una lista de `MapPoint` | 30 s |
| `GET /api/map/:id` | Responde una lista de `MapFigure`: solo los muñecos de quienes aceptaron salir en ese lugar | 60 s |
| `GET /api/health` | Dice si el servidor está vivo | No |
| `GET /api/time` | Hora del servidor, en milisegundos | Nunca |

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
    J->>S: ¿Hay algo nuevo? (cada 15 segundos)
    S-->>J: La pólvora de María
```

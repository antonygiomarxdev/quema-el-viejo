# Contrato

Si tu pieza cumple esto, encaja con las demás. Alcanza para trabajar por separado, sin servidor y sin esperar a nadie.

## Carpetas

| Carpeta | Qué hay |
|---|---|
| `src/piezas/<parte>/` | Un SVG por pieza |
| `src/quema/` | Explosión, cenizas y sonido |
| `src/mapa/` | Dibujo de Nicaragua y su animación |
| `src/demo/` y `demo/` | Páginas para probar cada parte por separado |
| `datos-de-prueba/` | Viejos y mapa inventados |
| `worker/` | Páginas y API |
| `migraciones/` | Cambios de la base, en orden |
| `pruebas/` | Lo que se revisa en cada pull request |

## Piezas dibujadas

- SVG con `viewBox="0 0 400 600"`, dibujado en su sitio sobre la silueta de `src/piezas/plantilla.svg`. La silueta llega con la guía visual; mientras tanto, los archivos `relleno.svg` marcan dónde va cada parte.
- Todo lo que no es la pieza queda transparente.
- Menos de 20 KB, sin texto, sin imágenes incrustadas y sin código.
- El archivo se llama como la pieza, en minúsculas y con guiones: `src/piezas/sombrero/de-paja.svg`.

Las piezas se apilan en este orden, de atrás hacia adelante: pantalón, camisa, cabeza, sombrero y accesorios.

Las reglas se revisan solas con `pnpm test`, y `/demo/piezas` muestra cada dibujo puesto sobre el viejo.

## Tipos

Están en `src/contrato.ts`:

```ts
export type Parte =
  | "cabeza" | "sombrero" | "camisa" | "pantalon" | "accesorio" | "polvora";

export interface Aporte {
  n: number;
  quien: string; // hasta 20 letras
  parte: Parte;
  pieza: string; // nombre del archivo, sin .svg
}

export interface Viejo {
  id: string;
  nombre: string; // hasta 24 letras
  frase: string | null; // hasta 100 letras
  quemaEn: number; // instante en UTC, en milisegundos
  aportes: Aporte[];
}

export interface PuntoMapa {
  id: number;
  nombre: string;
  quemaEn: number;
  polvora: number;
}
```

La medianoche de Nicaragua es `2027-01-01T06:00:00Z`, o sea `1798783200000`.

## Un viejo de ejemplo

Es `datos-de-prueba/viejo-familia.json`:

```json
{
  "id": "ejemplo",
  "nombre": "Don Chepe",
  "frase": "Que se lleve las deudas y los lunes",
  "quemaEn": 1798783200000,
  "aportes": [
    { "n": 1, "quien": "Juan", "parte": "cabeza", "pieza": "relleno" },
    { "n": 2, "quien": "Juan", "parte": "sombrero", "pieza": "relleno" },
    { "n": 3, "quien": "María", "parte": "camisa", "pieza": "relleno" },
    { "n": 4, "quien": "Tía Lucía", "parte": "pantalon", "pieza": "relleno" },
    { "n": 5, "quien": "Pedro", "parte": "accesorio", "pieza": "relleno" },
    { "n": 6, "quien": "María", "parte": "polvora", "pieza": "triquitraque" },
    { "n": 7, "quien": "Pedro", "parte": "polvora", "pieza": "triquitraque" }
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

`GET /api/mapa` responde así:

```json
[
  { "id": 8, "nombre": "León", "quemaEn": 1798783200000, "polvora": 340 },
  { "id": 10, "nombre": "Managua", "quemaEn": 1798783200000, "polvora": 2150 }
]
```

## Rutas

Hoy existen `GET /api/mapa` y `GET /api/salud`. Las demás son lo acordado para quien las construya.

| Ruta | Qué hace | Caché |
|---|---|---|
| `GET /v/:id` | Página del viejo | 60 s |
| `POST /api/viejos` | Crea un viejo | No |
| `GET /api/viejos/:id` | Responde un `Viejo` | 5 s |
| `POST /api/viejos/:id/aportes` | Agrega pieza o pólvora; responde 409 si esa parte ya está puesta | No |
| `DELETE /api/viejos/:id/aportes/:n` | Quien lo creó quita una pieza | No |
| `DELETE /api/viejos/:id` | Borra el viejo con el código privado | No |
| `GET /api/mapa` | Responde una lista de `PuntoMapa` | 30 s |
| `GET /api/salud` | Dice si el servidor está vivo | No |
| `GET /api/hora` | Hora del servidor, en milisegundos | Nunca |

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

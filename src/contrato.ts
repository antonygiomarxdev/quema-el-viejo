// Lo que comparten todas las piezas. La explicación está en docs/contrato.md.

export const PARTES = ["cabeza", "sombrero", "camisa", "pantalon", "accesorio", "polvora"] as const;
export type Parte = (typeof PARTES)[number];

/** Las partes que se dibujan, de atrás hacia adelante. */
export const CAPAS = ["pantalon", "camisa", "cabeza", "sombrero", "accesorio"] as const satisfies readonly Parte[];

/** Las partes que se pueden repetir en un mismo viejo. */
export const REPETIBLES: readonly Parte[] = ["accesorio", "polvora"];

export interface Aporte {
  n: number;
  /** Hasta 20 letras. */
  quien: string;
  parte: Parte;
  /** Nombre del archivo, sin .svg. */
  pieza: string;
}

export interface Viejo {
  id: string;
  /** Hasta 24 letras. */
  nombre: string;
  /** Hasta 100 letras. */
  frase: string | null;
  /** Instante en UTC, en milisegundos. */
  quemaEn: number;
  aportes: Aporte[];
}

export interface PuntoMapa {
  id: number;
  nombre: string;
  quemaEn: number;
  polvora: number;
}

/** La medianoche del 31 de diciembre de 2026 en Nicaragua. */
export const MEDIANOCHE_NICARAGUA = Date.UTC(2027, 0, 1, 6);

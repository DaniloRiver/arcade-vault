export type Category = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
export type AccentColor = "cyan" | "magenta" | "yellow" | "green";

export interface Game {
  /** Slug de ruta: "bloque-buster", "caida", ... */
  id: string;
  title: string;
  short: string;
  long: string;
  cat: Category;
  /** Clase CSS de portada: "cover-bricks", ... */
  cover: string;
  color: AccentColor;
  best: number;
  /** Texto ya formateado: "12.4K" */
  plays: string;
}

export interface ScoreRow {
  rank: number;
  name: string;
  score: number;
  /** "DD/MM/2026" */
  date: string;
}

export interface User {
  /** Mayúsculas, máx. 10 caracteres */
  name: string;
}

export interface SavedScore {
  /** Game.id */
  game: string;
  score: number;
  name: string;
  /** Date.now() */
  at: number;
}

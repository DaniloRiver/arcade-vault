// Dimensiones lógicas del campo de juego (el canvas se escala por CSS).
export const W = 800;
export const H = 600;

// Asteroides: el índice es el tamaño (1 = pequeño, 2 = mediano, 3 = grande).
export const RADII = [0, 16, 30, 50] as const;
export const SPEEDS = [0, 85, 55, 32] as const; // velocidad base (px/s)
export const POINTS = [0, 100, 50, 20] as const;

export const INITIAL_LIVES = 3;
export const INITIAL_ASTEROIDS = 4;
export const SAFE_DIST = 130; // distancia mínima al centro al generar asteroides

// Nave
export const SHIP_RADIUS = 12;
export const SHIP_ROT = 3.5; // rad/s
export const SHIP_THRUST = 260; // px/s²
export const SHIP_DRAG = 0.987;
export const SHIP_INVINCIBLE = 3; // s tras reaparecer
export const SHIP_SHOOT_COOLDOWN = 0.2; // s
export const SHIP_NOSE = 21;

// Bala
export const BULLET_SPEED = 520;
export const BULLET_TTL = 1.1;
export const BULLET_RADIUS = 2;

// Muerte de la nave
export const RESPAWN_DELAY = 2; // s

// Tope de dt por frame, evita saltos tras pausas o pestañas en segundo plano.
export const MAX_DT = 0.05;

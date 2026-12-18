-- Entrada nueva del catálogo: Tetris (juego real, SPEC 05).
-- Replica la entrada de lib/games.ts. Sin puntuaciones sembradas: el ranking arranca vacío.
-- No hacen falta GRANT nuevos: los permisos de 0003_grants.sql son por tabla.

insert into public.games (id, title, short, long, cat, cover, color, best, plays) values
  ('tetris', 'TETRIS', 'Encaja ocho tipos de pieza y limpia líneas.', 'Ocho piezas, incluida una tuerca con hueco, caen por un tablero de 10×20. Muévelas, rótalas y déjalas caer con precisión; cada 10 líneas sube el nivel y la caída se acelera. Una pieza fantasma te muestra dónde aterrizará.', 'PUZZLE', 'cover-tetris', 'cyan', 0, '0');

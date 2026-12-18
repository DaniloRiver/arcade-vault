-- Bloque Buster pasa a ser un juego real (SPEC 06): reemplaza la entrada simulada.
-- Se conservan id, portada (cover-bricks) y plays; cambian el texto largo y `best`.
-- Replica la entrada de lib/games.ts.
-- No hacen falta GRANT nuevos: los permisos de 0003_grants.sql son por tabla.

update public.games
set short = 'Rebota la pelota y destruye muros de neón.',
    long  = 'Mueve la paleta con las flechas o con el ratón, rebota la pelota y rompe todos los bloques de cinco niveles con patrones distintos: parrilla, pirámide, ajedrez, huecos y marco con cruz. La pelota se acelera con cada nivel y tienes tres vidas.',
    best  = 1980
where id = 'bloque-buster';

-- Las puntuaciones sembradas (hasta 288.295) eran inalcanzables: el máximo real del juego es 2.080
-- (208 bloques × 10). Se reemplazan solo las filas sembradas; nunca se tocan puntuaciones reales.
delete from public.scores where game_id = 'bloque-buster' and is_seed = true;

-- Mismos nombres, fechas y orden del ranking que en 0002; solo cambia `score`
-- (entre paréntesis, el valor original de 0002).
insert into public.scores (game_id, name, score, is_seed, created_at) values
  ('bloque-buster', 'Z3R0COOL',  1980, true, '2026-10-26T12:00:00Z'), -- 288295
  ('bloque-buster', 'RGB_QUEEN', 1860, true, '2026-05-20T12:00:00Z'), -- 275088
  ('bloque-buster', 'VAULT_07',  1750, true, '2026-07-26T12:00:00Z'), -- 265726
  ('bloque-buster', 'ARKADYA',   1640, true, '2026-08-03T12:00:00Z'), -- 263269
  ('bloque-buster', 'GLITCHA',   1520, true, '2026-08-10T12:00:00Z'), -- 253385
  ('bloque-buster', 'GLITCHA',   1410, true, '2026-06-20T12:00:00Z'), -- 232454
  ('bloque-buster', 'Z3R0COOL',  1300, true, '2026-03-05T12:00:00Z'), -- 232104
  ('bloque-buster', 'DROID_X',   1190, true, '2026-05-20T12:00:00Z'), -- 214488
  ('bloque-buster', 'MAGENTA88', 1080, true, '2026-08-19T12:00:00Z'), -- 210081
  ('bloque-buster', 'VAULT_07',   980, true, '2026-10-01T12:00:00Z'), -- 209958
  ('bloque-buster', 'MAGENTA88',  880, true, '2026-09-07T12:00:00Z'), -- 197855
  ('bloque-buster', 'CYBER_LU',   790, true, '2026-05-16T12:00:00Z'), -- 174442
  ('bloque-buster', 'NEONFOX',    700, true, '2026-05-20T12:00:00Z'), -- 160117
  ('bloque-buster', 'NEONFOX',    620, true, '2026-02-10T12:00:00Z'), -- 147679
  ('bloque-buster', 'PIXEL_DAD',  540, true, '2026-01-19T12:00:00Z'), -- 140654
  ('bloque-buster', 'ARKADYA',    470, true, '2026-11-19T12:00:00Z'), -- 112969
  ('bloque-buster', 'RETROVIRA',  400, true, '2026-12-17T12:00:00Z'), -- 90057
  ('bloque-buster', 'VECTORX',    330, true, '2026-05-03T12:00:00Z'), -- 77325
  ('bloque-buster', 'M00NRYU',    270, true, '2026-02-24T12:00:00Z'), -- 66441
  ('bloque-buster', 'ATARI_KID',  200, true, '2026-12-15T12:00:00Z'), -- 44370
  ('bloque-buster', 'VECTORX',    120, true, '2026-01-10T12:00:00Z'), -- 35990
  ('bloque-buster', 'PX_KAI',      40, true, '2026-02-13T12:00:00Z'); -- 4146

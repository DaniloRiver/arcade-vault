-- Permisos de tabla (GRANT). RLS filtra filas, pero antes hace falta el privilegio de tabla:
-- sin él PostgREST responde "permission denied for table ...".
-- Mínimo privilegio: anon/authenticated solo leen; service_role (clave secreta) lee e inserta.

revoke all on public.games  from anon, authenticated, service_role;
revoke all on public.scores from anon, authenticated, service_role;

grant select on public.games  to anon, authenticated, service_role;
grant select on public.scores to anon, authenticated;

grant select, insert on public.scores to service_role;

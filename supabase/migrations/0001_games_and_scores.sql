create table public.games (
  id         text primary key,            -- slug de ruta: "rocas", "caida", ...
  title      text not null,
  short      text not null,
  long       text not null,
  cat        text not null check (cat in ('ARCADE','PUZZLE','SHOOTER','VERSUS')),
  cover      text not null,               -- clase CSS: "cover-rocas"
  color      text not null check (color in ('cyan','magenta','yellow','green')),
  best       integer not null,            -- sembrado, no se recalcula
  plays      text not null                -- texto ya formateado: "15.6K"
);

create table public.scores (
  id         uuid primary key default gen_random_uuid(),
  game_id    text not null references public.games(id),
  name       text not null check (char_length(name) between 1 and 10),
  score      integer not null check (score >= 0),
  is_seed    boolean not null default false,
  created_at timestamptz not null default now()
);

create index scores_game_score_idx on public.scores (game_id, score desc);

alter table public.games  enable row level security;
alter table public.scores enable row level security;

create policy "games_read_all"  on public.games  for select to anon, authenticated using (true);
create policy "scores_read_all" on public.scores for select to anon, authenticated using (true);
-- Sin políticas de insert/update/delete: solo escribe la clave secreta (omite RLS).

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Arcade Vault: an online platform for playing games and competing for the highest score (package name is `arcade-vult`). The app is functional: 7 screens (home, library, game detail/leaderboard, player, hall of fame, about with contact form, auth), a Supabase-backed leaderboard, and 3 games with real engines (`rocas`, `tetris`, `bloque-buster`); the other catalog games still run a simulated match.

Routes: `/` (home), `/library`, `/games/[id]` (detail + leaderboard), `/games/[id]/play` (player), `/hall-of-fame`, `/about`, `/auth`, and `GET /api/health/supabase`.

The project follows Spec Driven Design, based on `/spec` and `/spec-impl`, using the skills from `Klerith/fernando-skills` (installed with `npx skills@latest add Klerith/fernando-skills`, pinned in `skills-lock.json`). Reference material lives in `references/` (`templates/` = HTML/JSX prototype of the UI, `started-games/` = vanilla game sources to port).

## Commands

- `npm run dev` (Turbopack, http://localhost:3000), `npm run build` / `npm run start`, `npm run lint` (ESLint flat config).
- No test runner is configured yet.

## Skills

Usa siempre /frontend-design para diseñar la interfaz de usuario.

Spec-driven workflow (all in `.claude/skills/`, user-invoked only):

- `/spec <descripción>`: designs a spec section by section, asking clarifying questions first; writes `specs/NN-<nombre>.md` (template in `.claude/skills/spec/template.md`).
- `/spec-impl <NN-nombre>`: implements an approved spec (its `Estado` must mean "Aprobado"); creates a branch named after the spec and implements step by step, pausing to review diffs.
- `/add-game <carpeta de references/started-games o descripción>`: specifies a new real game (ported from `references/started-games/` or built from scratch) with its leaderboard; generates the spec in `specs/` in `Borrador` state and stops, then it is implemented with `/spec-impl`. Technical pattern in `.claude/skills/add-game/pattern.md`, spec skeleton in `spec-template.md`.

Specs so far: `01` visual MVP, `02` contact/Resend, `02` Supabase foundation, `03` Asteroids, `04` leaderboard + games table, `05` Tetris, `06` Bloque Buster. Each spec lives on its own branch/PR (`spec-NN-...`). New work goes in a new numbered spec; the `Estado` field is not always updated after implementation, so check the code, not just the status.

## Tooling and hooks

- `.claude/settings.json` registers a `PostToolUse` hook (`Write|Edit`) running `.claude/hooks/format-and-lint.mjs`: Prettier on every edited file in the project, plus `eslint --fix` for JS/TS. Lint errors it cannot fix are reported back.
- `.mcp.json` configures the Supabase MCP server (HTTP, scoped to this project's ref); `settings.local.json` enables it. Use it to inspect tables or apply migrations, but keep the SQL versioned in `supabase/migrations/`.
- `demos/Demo.tsx` is a throwaway file, not part of the app.

## Next.js version caveat

This is Next.js 16.5.1 with React 19.3 and has breaking changes versus common training data. Before writing Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (`app/`, `index.md`, `llms.txt`). `AGENTS.md` is auto-maintained by `next dev` (it re-creates itself if removed); commit it rather than deleting it. It also has an agent-feedback reporting step, enabled via `experimental.agentFeedback`.

## Configuration notes

- `next.config.ts` enables `cacheComponents` and `partialPrefetching`, which change data fetching, caching and prefetching behavior. Check the docs for these before writing pages or data access.
- Tailwind CSS v4 is wired through a Turbopack rule (`@tailwindcss/turbopack` loader for `*.css`) in `next.config.ts`, not through PostCSS. Styles come from `@import "tailwindcss"` in `app/globals.css`, with theme tokens in `@theme inline`.
- `app/layout.tsx` types its props with the global `LayoutProps<"/">` helper (generated route types), not hand-written props.
- Path alias: `@/*` maps to the repo root (not `src/`).
- Fonts: Geist and Geist Mono via `next/font/google`, exposed as the `--font-geist-sans` and `--font-geist-mono` CSS variables.
- Contact form (`/about`): `app/about/actions.ts` sends the email with Resend via a Server Action. Server-only env vars in `.env.local` (template in `.env.example`): `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_TO_EMAIL`. Before deploying, `CONTACT_FROM_EMAIL` must use a domain verified in Resend (not `onboarding@resend.dev`).
- Supabase: clients in `lib/supabase/` — `client.ts` (browser), `server.ts` (Server Components, Route Handlers and Server Actions; reads cookies, so it needs `<Suspense>` under `cacheComponents` and cannot be used inside `use cache`) and `admin.ts` (secret key, bypasses RLS, server-only; never import it from a `"use client"` file). Env vars in `.env.local` (template in `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and the server-only `SUPABASE_SECRET_KEY`. `GET /api/health/supabase` is a connectivity check. Setup steps are in `README.md`.
- Database: tables `games` and `scores` live in Supabase; the SQL is versioned in `supabase/migrations/` (`0001` schema, `0002` seed, `0003` grants, `0004` Tetris catalog entry, `0005` Bloque Buster catalog text and rescaled seed scores) and applied in order, new changes go in a new numbered file rather than editing applied ones. RLS allows public reads only; there is no insert policy, so writes go through the `submitScore` Server Action (`app/games/[id]/play/actions.ts`, validation in `lib/score-input.ts`) using the secret key. New tables also need explicit `GRANT`s: this project does not grant `select` to `anon` by default. Reads go through `lib/scores.ts` (`getTopScores`, `getTopScoresByGame`).
- Real games: `rocas`, `tetris` and `bloque-buster` have real engines (TypeScript, no React) in `lib/games/<id>/`, mounted by a `"use client"` canvas component `components/<id>-canvas.tsx` (`bloque-buster` replaced its former simulated entry, keeping its `id`, cover and `plays`). Static assets a game needs (e.g. the `bloque-buster` spritesheet) are served from `public/games/<id>/`. `lib/games/registry.ts` (`REAL_GAMES`, keyed by game `id`) maps each to its canvas component, controls legend and optional `startLevel` range; `components/game-player.tsx` looks the game up there and any `id` not in the registry keeps the simulated match. The HUD shows lives/level only when the engine's `GameSnapshot` has them. All engines share the lifecycle `start/restart/pause/resume/stop/destroy` and the `onChange`/`onGameOver` callbacks; see `.claude/skills/add-game/pattern.md`. Under `cacheComponents`, `<Activity>` hides routes instead of unmounting them, so effects are cleaned up on hide and re-created on show (the canvas effect creates and destroys the engine).

  Implemented games (same table in `references/implemented-games.md`, taken from the `games` table; update both when a game is added):

  | ID              | Título        | Categoría | Descripción breve                           | Color  |
  | --------------- | ------------- | --------- | ------------------------------------------- | ------ |
  | `bloque-buster` | BLOQUE BUSTER | ARCADE    | Rebota la pelota y destruye muros de neón.  | cyan   |
  | `rocas`         | ROCAS         | SHOOTER   | Pulveriza asteroides en gravedad cero.      | yellow |
  | `tetris`        | TETRIS        | PUZZLE    | Encaja ocho tipos de pieza y limpia líneas. | cyan   |

- Formatting hook: edits to `app/globals.css` made with `Edit`/`Write` get the whole file reformatted by Prettier (a ~2600-line diff). Apply targeted changes to that file with a script instead.
- Scores and auth state: the leaderboard (`/games/[id]`, `/hall-of-fame`) reads real data from Supabase and "GUARDAR PUNTUACIÓN" writes to it, keeping `av_scores` in `localStorage` as a local backup. Login is still simulated (`AuthProvider` + `av_user`), so submissions are anonymous. The UI catalog still comes from `lib/games.ts` and is duplicated in the `games` table, so a new game must be added in both. `best` and `plays` are seeded values, not computed.

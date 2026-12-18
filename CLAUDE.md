# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Arcade Vault: an online platform for playing games and competing for the highest score (package name is `arcade-vult`). Early stage — only the Create Next App scaffold exists so far (`app/layout.tsx`, `app/page.tsx`, `app/globals.css`); the default metadata/page content has not been replaced yet.

The README states the project follows Spec Driven Design, based on `/spec` and `/spec-impl`, using the skills from `Klerith/fernando-skills` (installed with `npx skills@latest add Klerith/fernando-skills`).

## Skills

Usa siempre /frontend-design para diseñar la interfaz de usuario.

Usa `/add-game <carpeta de references/started-games o descripción>` para especificar un juego real nuevo (portado desde `references/started-games/` o creado desde cero) con su leaderboard; genera la spec en `specs/` y después se implementa con `/spec-impl`. El skill vive en `.claude/skills/add-game/` (patrón técnico en `pattern.md`).

No test runner is configured yet.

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
- Formatting hook: edits to `app/globals.css` made with `Edit`/`Write` get the whole file reformatted by Prettier (a ~2600-line diff). Apply targeted changes to that file with a script instead.
- Scores and auth state: the leaderboard (`/games/[id]`, `/hall-of-fame`) reads real data from Supabase and "GUARDAR PUNTUACIÓN" writes to it, keeping `av_scores` in `localStorage` as a local backup. Login is still simulated (`AuthProvider` + `av_user`), so submissions are anonymous. The UI catalog still comes from `lib/games.ts` and is duplicated in the `games` table, so a new game must be added in both. `best` and `plays` are seeded values, not computed.

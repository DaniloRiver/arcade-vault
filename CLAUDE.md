# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Arcade Vault: an online platform for playing games and competing for the highest score (package name is `arcade-vult`). Early stage — only the Create Next App scaffold exists so far (`app/layout.tsx`, `app/page.tsx`, `app/globals.css`); the default metadata/page content has not been replaced yet.

The README states the project follows Spec Driven Design, based on `/spec` and `/spec-impl`, using the skills from `Klerith/fernando-skills` (installed with `npx skills@latest add Klerith/fernando-skills`).

## Skills
Usa siempre /frontend-design para diseñar la interfaz de usuario.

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

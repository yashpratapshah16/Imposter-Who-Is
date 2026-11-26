---
name: nextjs-app-router
description: Build and maintain the Imposter game's Next.js App Router application, server routes, responsive pages, and Vercel deployment readiness.
---

# Next.js App Router Skill

- Read `docs/PROJECT_SPEC.md` and `docs/ARCHITECTURE.md` first.
- Use Next.js App Router and TypeScript strict mode.
- Keep server components as the default; add client components only for interactive UI, browser APIs, Convex subscriptions, or LiveKit controls.
- Keep provider secrets in server-only environment variables.
- Validate external input with Zod or Convex validators.
- Use `fetch` or provider SDKs; do not add Axios.
- Use npm.
- Build mobile-first and test responsive states.
- Avoid unnecessary global state; derive UI from authoritative Convex state or local offline engine state.
- Ensure loading, empty, error, disconnected, and permission-denied states are designed.
- Run lint, typecheck, tests, and `npm run build` before completion.

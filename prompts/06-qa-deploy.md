# Phase 6 — Full QA, Security Review, and Vercel Deployment

Perform a complete production-readiness review.

Test:
- Offline mode with network disabled.
- Online 3-player and 10-player games.
- Guest join/reconnect and host disconnect/transfer.
- Role privacy: each player can read only their own role before reveal.
- One-word clue enforcement.
- One vote per player and tie revote.
- Imposter final guess.
- Chat rate/length limits.
- Optional media and permission denial.
- Mobile and desktop layouts.
- Room expiry and cleanup.

Security review:
- No secrets in browser bundle.
- No public query leaks role/answer/hint.
- No client-authoritative winner/score/phase.
- LiveKit tokens require room membership.
- Validate input and escape chat output.
- Check dependency vulnerabilities and production environment configuration.

Deployment:
- Prepare separate development and production Convex deployments.
- Configure Vercel environment variables with placeholders documented, never commit secrets.
- Deploy Next.js to Vercel.
- Verify production URL, room join, realtime updates, and optional media.
- Add privacy and terms pages.
- Document rollback and operational troubleshooting.

Run lint, typecheck, unit tests, integration tests, E2E tests, and production build. Report actual outcomes, unresolved risks, and deployment URLs only if deployment really succeeded.

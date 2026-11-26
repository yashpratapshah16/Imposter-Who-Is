# Production Deployment Checklist (Convex + Vercel)

## 1. Deploy Convex Backend to Production
1. Push schema and functions to your Convex production deployment:
   ```bash
   npx convex deploy
   ```
2. Set server-side Convex environment variables on the **production** deployment:
   ```bash
   npx convex env set ADMIN_PACKS_PASSWORD "<strong-admin-password>" --prod
   ```
3. Copy your production Convex URL (`https://<your-deployment>.convex.cloud`).

---

## 2. Deploy Next.js Frontend to Vercel
1. Connect the repository to Vercel (or run `npx vercel --prod`).
2. Configure the following Environment Variables in **Vercel Project Settings → Environment Variables**:
   - `NEXT_PUBLIC_CONVEX_URL` = `https://<your-deployment>.convex.cloud`
   - `NEXT_PUBLIC_APP_URL` = `https://<your-domain>.vercel.app`
   - `ADMIN_PACKS_PASSWORD` = `<same strong admin password>`
3. Verify `/api/health` returns `{"status":"ok"}` after deployment.

---

## 3. Pre-Deploy Verification Commands
Run all checks locally before promoting to production:
```bash
npm run typecheck
npm test
npm run lint
npm run build
node scripts/audit-bundle.mjs
npx playwright test
```

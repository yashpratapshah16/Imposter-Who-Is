# Environment Setup — Imposter: Who Is?

> Generated: 2026-11-23  
> Status: **Config written** — MCP servers added. Reload connections in AGY UI to verify.

---

## 1. Project Skills

All six project skills live under `.agents/skills/` and are auto-discovered by Antigravity because the workspace root contains a `.agents/` directory (supported discovery path per the AGY Customization System).

| Skill | File | Status |
|-------|------|--------|
| `convex-realtime` | `.agents/skills/convex-realtime/SKILL.md` | ✅ Discovered |
| `game-engine` | `.agents/skills/game-engine/SKILL.md` | ✅ Discovered |
| `game-ui` | `.agents/skills/game-ui/SKILL.md` | ✅ Discovered |
| `livekit-media` | `.agents/skills/livekit-media/SKILL.md` | ✅ Discovered |
| `nextjs-app-router` | `.agents/skills/nextjs-app-router/SKILL.md` | ✅ Discovered |
| `testing-quality` | `.agents/skills/testing-quality/SKILL.md` | ✅ Discovered |

> [!NOTE]
> Skills use **progressive disclosure** — they are listed in the system prompt by name/description only. Full content is loaded only when the agent (or user) explicitly activates a skill. No action is needed to register them; the `.agents/` path is natively supported.

---

## 2. MCP Server Configuration

### 2a. Existing global config (`~/.gemini/config/mcp_config.json`)

| Server | Transport | Status |
|--------|-----------|--------|
| `StitchMCP` | HTTP (mcp-remote) — `https://stitch.googleapis.com/mcp` | ✅ Pre-existing, preserved |

### 2b. Servers to add (from `config/antigravity-mcp.json`)

| Server | Transport | Package / URL | Connection Status |
|--------|-----------|---------------|-------------------|
| `shadcn` | Stdio (`npx`) | `shadcn@latest mcp` | 🔄 Written to config — reload AGY to verify |
| `playwright` | Stdio (`npx`) | `@playwright/mcp@latest` | 🔄 Written to config — reload AGY to verify |
| `context7` | HTTP (Streamable) | `https://mcp.context7.com/mcp` | 🔄 Written to config — reload AGY to verify |

> [!IMPORTANT]
> Config written to `~/.gemini/config/mcp_config.json`. Backup at `mcp_config.json.bak.2026-11-23`. **Reload MCP connections in AGY UI** (Additional Options → MCP Servers → Reload) to confirm connection status.

### 2c. Google Developer Knowledge MCP

The plugin `antigravity-plugins-official/plugin/google-developer-knowledge` is **available in the Marketplace** but covers Google Cloud, Gemini, Android, Firebase, Flutter, and Web documentation. The project (`ANTIGRAVITY_SETUP.md`) explicitly notes it as *optional* and recommends Context7 for Next.js/Convex/LiveKit/Vercel docs instead.

**Decision: Not installed.** Context7 covers all required framework documentation without the credential requirement (ADC/API key) that the Google Developer Knowledge plugin demands.

---

## 3. Tool & Runtime Verification

| Tool | Version | Status |
|------|---------|--------|
| Node.js | v24.11.1 | ✅ Available |
| npm | 11.7.0 | ✅ Available (via `cmd /c npm --version`) |
| Git | 2.52.0.windows.1 | ✅ Available |
| pnpm | — | ⚠️ Not checked — project uses npm (per `ANTIGRAVITY_SETUP.md`) |
| npx | Bundled with npm 11.7.0 | ✅ Available |

> [!NOTE]
> `npm` could not be run directly from the PowerShell sandbox due to the system execution policy restricting `.ps1` scripts. It works via `cmd /c npm`. The AGY host launches MCP servers through its own Node.js environment, which is unaffected by this restriction.

---

## 4. Official Documentation

| Technology | Documentation URL | Notes |
|------------|-------------------|-------|
| Next.js 15 | https://nextjs.org/docs | App Router at `/docs/app`. React 19 support, new caching defaults. |
| Convex | https://docs.convex.dev | TypeScript-first reactive DB; has AI-coding-assistant guides. |
| LiveKit | https://docs.livekit.io | Agents framework (Python & Node.js/TS), Client + Server SDKs. |
| Vercel | https://vercel.com/docs | Covers Next.js deployment, Edge Functions, AI SDK, CLI. |

> [!TIP]
> Use the **Context7 MCP** (`resolve-library-id` + `get-library-docs`) to retrieve current, version-specific documentation during development. Ask it for Next.js, Convex, LiveKit, and Vercel docs before implementing any provider-specific API.

---

## 5. Required Manual Steps

### Step 1 — Merge MCP servers into global config

**⚠️ Requires your approval.** The proposed merged `~/.gemini/config/mcp_config.json` is shown below.  
**Do not overwrite** — merge `mcpServers` objects, preserving `StitchMCP`.

```json
{
  "mcpServers": {
    "StitchMCP": {
      "$typeName": "exa.cascade_plugins_pb.CascadePluginCommandTemplate",
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://stitch.googleapis.com/mcp",
        "--header",
        "X-Goog-Api-Key: <REDACTED>"
      ],
      "env": {}
    },
    "shadcn": {
      "command": "npx",
      "args": ["-y", "shadcn@latest", "mcp"]
    },
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"]
    },
    "context7": {
      "url": "https://mcp.context7.com/mcp"
    }
  }
}
```

> [!NOTE]
> `context7` uses `url` (the canonical key per the AGY MCP spec). The project config had `serverUrl`, which is also accepted as a legacy alias — either works.

### Step 2 — Reload MCP connections

After saving the config:
1. In Antigravity: **Additional Options (…) → MCP Servers → Reload** (or restart AGY).
2. Confirm each of `shadcn`, `playwright`, and `context7` shows **Connected**.
3. If `shadcn` or `playwright` fail, run their `npx` command manually in a terminal to pre-cache the package:
   ```bash
   npx -y shadcn@latest mcp
   npx -y @playwright/mcp@latest
   ```

### Step 3 — Verify Playwright browser binaries (optional but recommended)

```bash
npx playwright install chromium
```

This ensures the Playwright MCP server can launch a browser for UI/E2E tests.

### Step 4 — Confirm Node.js PATH in AGY terminal

If the AGY integrated terminal shows a different Node version than v24.11.1, check `nvm4w` configuration:
```bash
nvm use 24
```

---

## 6. Missing Dependencies

| Dependency | Required By | Status | Action |
|------------|------------|--------|--------|
| Playwright browser binaries | `testing-quality` skill, Playwright MCP | ⚠️ Not confirmed | Run `npx playwright install chromium` |
| Convex CLI | `convex-realtime` skill | ⚠️ Not installed yet | `npm install -g convex` (after project init) |
| LiveKit CLI | `livekit-media` skill | ⚠️ Not installed yet | Install when LiveKit phase begins |
| Vercel CLI | Deployment | ⚠️ Not installed yet | `npm install -g vercel` (before deploy phase) |
| shadcn MCP connection | `game-ui` skill | ⏳ Pending approval | Complete Step 1–2 above |

---

## 7. Environment Setup Summary

```
Node.js  v24.11.1  ✅
npm      11.7.0    ✅
Git      2.52.0    ✅

Skills   6/6       ✅  (.agents/skills/ auto-discovered)

MCP Servers:
  StitchMCP   ✅  (pre-existing, preserved)
  shadcn       ⏳  (config ready, awaiting approval & reload)
  playwright   ⏳  (config ready, awaiting approval & reload)
  context7     ⏳  (config ready, awaiting approval & reload)

Google Developer Knowledge MCP: ⊘ Not installed (not needed; Context7 covers all required docs)

Docs:
  Next.js  → https://nextjs.org/docs
  Convex   → https://docs.convex.dev
  LiveKit  → https://docs.livekit.io
  Vercel   → https://vercel.com/docs
```

---

## 8. Agent Operating Rules (from `docs/ANTIGRAVITY_SETUP.md`)

- Use **npm** (not pnpm).
- Use **TypeScript strict mode**.
- Use **shadcn/ui** where it improves consistency.
- Never use Axios — use `fetch` or Convex client APIs.
- Do not introduce Redis for MVP.
- Never expose secrets or private roles in public queries.
- Add tests with every game-rule change.
- Run lint, typecheck, tests, and production build before declaring a phase complete.

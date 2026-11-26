# Antigravity Setup

## 1. Recommended MCP servers
Install only these initially:
1. **shadcn MCP** — discover and add shadcn/ui components and registries.
2. **Context7 MCP** — retrieve current library documentation; ask it for current Next.js, Convex, LiveKit, and Vercel docs before implementing provider-specific APIs.
3. **Playwright MCP** — browser interaction and UI/E2E verification.

Optional:
- Google Developer Knowledge MCP if you specifically need Google developer documentation.
- Convex official agent skills/rules from current Convex documentation. Prefer the official maintained instructions over an unofficial MCP server.

Do not install a large collection of overlapping MCP servers. Add more only when a real task requires them.

## 2. Install steps
1. Open Antigravity.
2. Open Agent panel > MCP Servers > Manage MCP Servers.
3. Open raw configuration.
4. Merge the contents of `config/antigravity-mcp.json` into the existing `mcpServers` object. Do not overwrite existing servers.
5. Save and restart/reload MCP connections.
6. Confirm each server reports connected.
7. If a server fails, inspect Antigravity MCP logs and run its command manually in a terminal to diagnose Node/npm/network issues.

For Context7, use the remote server URL in the config. If the current Antigravity version expects a different remote-server config shape, follow its MCP UI's generated schema rather than forcing this example.

## 3. Project skills
Skills are included in `.agents/skills/`. Keep them version-controlled with the project. Each skill should be invoked when its task is relevant; do not paste all skill text into every prompt.

## 4. Agent operating rules
- Read project docs before editing.
- Plan before implementation.
- Work in one phase at a time.
- Do not silently change locked decisions.
- Use npm, not pnpm.
- Use TypeScript strict mode.
- Use shadcn/ui where it improves consistency.
- Never use Axios; use fetch or Convex client APIs.
- Do not introduce Redis for MVP.
- Never expose secrets or private roles in public queries.
- Add tests with every game-rule change.
- Run lint, typecheck, tests, and production build before declaring a phase complete.
- Do not claim a feature works unless it has been exercised or tested.
- Keep each Markdown document under 500 lines.

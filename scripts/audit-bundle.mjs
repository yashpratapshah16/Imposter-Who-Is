/**
 * scripts/audit-bundle.mjs
 *
 * Scans .next/static/ to verify no server-only secrets or env var names
 * were accidentally bundled into client-side JavaScript.
 */

import fs from "node:fs";
import path from "node:path";

const STATIC_DIR = path.resolve(process.cwd(), ".next/static");

const FORBIDDEN_PATTERNS = [
  "ADMIN_PACKS_PASSWORD",
  "GUEST_JWT_SECRET",
  "LIVEKIT_API_SECRET",
  "CONVEX_DEPLOY_KEY",
];

function walkDir(dir) {
  let files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files = files.concat(walkDir(fullPath));
    } else if (entry.name.endsWith(".js")) {
      files.push(fullPath);
    }
  }
  return files;
}

if (!fs.existsSync(STATIC_DIR)) {
  console.error("ERROR: .next/static not found. Run `npm run build` first.");
  process.exit(1);
}

const jsFiles = walkDir(STATIC_DIR);
let violations = 0;

for (const file of jsFiles) {
  const content = fs.readFileSync(file, "utf8");
  for (const pattern of FORBIDDEN_PATTERNS) {
    if (content.includes(pattern)) {
      console.error(`SECRET LEAK FOUND: "${pattern}" in ${path.relative(process.cwd(), file)}`);
      violations++;
    }
  }
}

if (violations > 0) {
  console.error(`Bundle audit failed with ${violations} violation(s).`);
  process.exit(1);
}

console.log(`Bundle secret audit passed (${jsFiles.length} static JS chunks scanned, 0 leaks).`);

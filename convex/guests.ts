import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { QueryCtx, MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";

/**
 * Hash a high-entropy session token using Web Crypto SHA-256.
 */
export async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Verify and retrieve a guest session by its secret token.
 * Throws an error if invalid.
 */
export async function requireSession(
  ctx: QueryCtx | MutationCtx,
  sessionToken: string,
): Promise<Doc<"guestSessions">> {
  if (!sessionToken || sessionToken.trim().length === 0) {
    throw new Error("Unauthorized: missing session token.");
  }
  const tokenHash = await hashToken(sessionToken.trim());
  const session = await ctx.db
    .query("guestSessions")
    .withIndex("by_tokenHash", (q) => q.eq("tokenHash", tokenHash))
    .unique();

  if (!session) {
    throw new Error("Unauthorized: invalid or expired session token.");
  }
  return session;
}

/**
 * Register or restore a guest session in a mutation context.
 * Validates minimum token length (16 chars) to enforce high entropy.
 */
export async function ensureSession(
  ctx: MutationCtx,
  sessionToken: string,
): Promise<Doc<"guestSessions">> {
  const trimmed = sessionToken.trim();
  if (trimmed.length < 16) {
    throw new Error("Invalid session token: must be at least 16 characters.");
  }
  const tokenHash = await hashToken(trimmed);
  const existing = await ctx.db
    .query("guestSessions")
    .withIndex("by_tokenHash", (q) => q.eq("tokenHash", tokenHash))
    .unique();

  const now = Date.now();
  if (existing) {
    await ctx.db.patch(existing._id, { lastSeenAt: now });
    return { ...existing, lastSeenAt: now };
  }

  const sessionId = await ctx.db.insert("guestSessions", {
    tokenHash,
    createdAt: now,
    lastSeenAt: now,
  });
  const created = await ctx.db.get(sessionId);
  if (!created) {
    throw new Error("Failed to create guest session.");
  }
  return created;
}

/**
 * Register or restore a guest session with the provided token.
 */
export const getOrCreateSession = mutation({
  args: { sessionToken: v.string() },
  handler: async (ctx, args) => {
    const session = await ensureSession(ctx, args.sessionToken);
    return { sessionId: session._id };
  },
});

/**
 * Check if a session exists and is valid.
 */
export const checkSession = query({
  args: { sessionToken: v.string() },
  handler: async (ctx, args) => {
    try {
      const session = await requireSession(ctx, args.sessionToken);
      return { valid: true, sessionId: session._id };
    } catch {
      return { valid: false, sessionId: null };
    }
  },
});

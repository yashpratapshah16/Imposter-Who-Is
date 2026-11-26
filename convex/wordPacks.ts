import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { ensureSession, requireSession } from "./guests";
import { validateWordPackEntries } from "../lib/game-core/wordPackValidation";

const entryValidator = v.object({
  answer: v.string(),
  hintWord: v.string(),
  aliases: v.array(v.string()),
});

function normalizeEntries(
  entries: Array<{ answer: string; hintWord: string; aliases: string[] }>,
) {
  return entries.map((e) => ({
    answer: e.answer.trim().replace(/\s+/g, " ").toUpperCase(),
    hintWord: e.hintWord.trim().toUpperCase(),
    aliases: e.aliases
      .map((a) => a.trim().replace(/\s+/g, " ").toUpperCase())
      .filter(Boolean),
  }));
}

function validatePackMetaAndEntries(
  name: string,
  entries: Array<{ answer: string; hintWord: string; aliases: string[] }>,
) {
  const trimmedName = name.trim();
  if (trimmedName.length === 0 || trimmedName.length > 32) {
    throw new Error("Pack name must be between 1 and 32 characters.");
  }
  if (entries.length < 3) {
    throw new Error("Custom pack must have at least 3 word pairs.");
  }
  if (entries.length > 50) {
    throw new Error("Custom pack can have at most 50 word pairs.");
  }

  const normalized = normalizeEntries(entries);
  const validation = validateWordPackEntries(normalized);
  if (!validation.valid) {
    const firstErr = validation.errors[0];
    throw new Error(
      `Entry #${firstErr.index + 1}: ${firstErr.error}`,
    );
  }
  return { trimmedName, normalized };
}

/**
 * List custom word packs owned by the calling guest session.
 */
export const listMyCustomPacks = query({
  args: {
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    if (!args.sessionToken || args.sessionToken.trim().length < 16) {
      return [];
    }
    try {
      const session = await requireSession(ctx, args.sessionToken);
      const packs = await ctx.db
        .query("customWordPacks")
        .withIndex("by_ownerSessionId", (q) => q.eq("ownerSessionId", session._id))
        .collect();
      return packs.sort((a, b) => b.updatedAt - a.updatedAt);
    } catch {
      return [];
    }
  },
});

/**
 * Create a new custom word pack for the calling guest session.
 */
export const createCustomPack = mutation({
  args: {
    sessionToken: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    entries: v.array(entryValidator),
  },
  handler: async (ctx, args) => {
    const session = await ensureSession(ctx, args.sessionToken);
    const { trimmedName, normalized } = validatePackMetaAndEntries(
      args.name,
      args.entries,
    );

    const now = Date.now();
    const packId = await ctx.db.insert("customWordPacks", {
      ownerSessionId: session._id,
      name: trimmedName,
      description: args.description?.trim() || undefined,
      entries: normalized,
      createdAt: now,
      updatedAt: now,
    });

    return { packId };
  },
});

/**
 * Update an existing custom word pack owned by the caller.
 */
export const updateCustomPack = mutation({
  args: {
    sessionToken: v.string(),
    packId: v.id("customWordPacks"),
    name: v.string(),
    description: v.optional(v.string()),
    entries: v.array(entryValidator),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const existing = await ctx.db.get(args.packId);
    if (!existing) {
      throw new Error("Custom pack not found.");
    }
    if (existing.ownerSessionId !== session._id) {
      throw new Error("Unauthorized: you can only edit your own custom packs.");
    }

    const { trimmedName, normalized } = validatePackMetaAndEntries(
      args.name,
      args.entries,
    );

    await ctx.db.patch(args.packId, {
      name: trimmedName,
      description: args.description?.trim() || undefined,
      entries: normalized,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

/**
 * Delete a custom word pack owned by the caller.
 */
export const deleteCustomPack = mutation({
  args: {
    sessionToken: v.string(),
    packId: v.id("customWordPacks"),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const existing = await ctx.db.get(args.packId);
    if (!existing) return { deleted: false };
    if (existing.ownerSessionId !== session._id) {
      throw new Error("Unauthorized: you can only delete your own custom packs.");
    }

    await ctx.db.delete(args.packId);
    return { deleted: true };
  },
});

/**
 * List metadata for admin-uploaded word packs (publicly selectable in room settings).
 */
export const listUploadedPacks = query({
  args: {},
  handler: async (ctx) => {
    const packs = await ctx.db.query("uploadedWordPacks").collect();
    return packs
      .map((p) => ({
        _id: p._id,
        slug: p.slug,
        name: p.name,
        description: p.description ?? "",
        entryCount: p.entries.length,
        updatedAt: p.updatedAt,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  },
});

/**
 * List admin-uploaded word packs with entries for client-side offline play.
 */
export const listUploadedPacksWithEntries = query({
  args: {},
  handler: async (ctx) => {
    const packs = await ctx.db.query("uploadedWordPacks").collect();
    return packs
      .map((p) => ({
        _id: p._id,
        slug: p.slug,
        name: p.name,
        description: p.description ?? "",
        entries: p.entries,
        updatedAt: p.updatedAt,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  },
});

/**
 * Bulk upsert an admin-uploaded word pack (called from password-protected /api/admin/word-packs).
 */
export const bulkUpsertPack = mutation({
  args: {
    adminSecret: v.string(),
    slug: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    entries: v.array(
      v.object({
        answer: v.string(),
        hintWord: v.string(),
        aliases: v.array(v.string()),
        difficulty: v.optional(v.string()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const expectedSecret = process.env.ADMIN_PACKS_PASSWORD;
    if (!expectedSecret) {
      throw new Error(
        "ADMIN_PACKS_PASSWORD is not configured in Convex environment.",
      );
    }
    if (args.adminSecret !== expectedSecret) {
      throw new Error("Unauthorized: invalid admin password.");
    }

    const cleanSlug = args.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "");
    if (!cleanSlug || cleanSlug.length > 40) {
      throw new Error("Pack slug must be 1–40 lowercase letters, numbers, or hyphens.");
    }

    const trimmedName = args.name.trim();
    if (!trimmedName || trimmedName.length > 40) {
      throw new Error("Pack name must be between 1 and 40 characters.");
    }

    if (args.entries.length < 3) {
      throw new Error("Bulk pack must contain at least 3 word pairs.");
    }
    if (args.entries.length > 500) {
      throw new Error("Bulk pack can contain at most 500 word pairs.");
    }

    const normalized = args.entries.map((e) => ({
      answer: e.answer.trim().replace(/\s+/g, " ").toUpperCase(),
      hintWord: e.hintWord.trim().toUpperCase(),
      aliases: e.aliases
        .map((a) => a.trim().replace(/\s+/g, " ").toUpperCase())
        .filter(Boolean),
      difficulty:
        e.difficulty === "medium" || e.difficulty === "hard"
          ? e.difficulty
          : "easy",
    }));

    const validation = validateWordPackEntries(normalized);
    if (!validation.valid) {
      const firstErr = validation.errors[0];
      throw new Error(`Row #${firstErr.index + 1}: ${firstErr.error}`);
    }

    const existing = await ctx.db
      .query("uploadedWordPacks")
      .withIndex("by_slug", (q) => q.eq("slug", cleanSlug))
      .unique();

    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        name: trimmedName,
        description: args.description?.trim() || undefined,
        entries: normalized,
        updatedAt: now,
      });
      return { packId: existing._id, slug: cleanSlug, count: normalized.length, updated: true };
    }

    const packId = await ctx.db.insert("uploadedWordPacks", {
      slug: cleanSlug,
      name: trimmedName,
      description: args.description?.trim() || undefined,
      entries: normalized,
      updatedAt: now,
    });
    return { packId, slug: cleanSlug, count: normalized.length, updated: false };
  },
});

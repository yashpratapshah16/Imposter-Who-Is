import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireSession } from "./guests";

/**
 * Send a chat message in the room.
 */
export const sendMessage = mutation({
  args: {
    roomId: v.id("rooms"),
    sessionToken: v.string(),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const trimmed = args.message.trim();
    if (trimmed.length === 0) {
      throw new Error("Message cannot be empty.");
    }
    if (trimmed.length > 150) {
      throw new Error("Message cannot exceed 150 characters.");
    }

    const player = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", args.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!player) {
      throw new Error("Player not found in this room.");
    }

    const now = Date.now();
    await ctx.db.insert("chatMessages", {
      roomId: args.roomId,
      playerId: player._id,
      senderName: player.nickname,
      message: trimmed,
      isSystem: false,
      createdAt: now,
    });
  },
});

/**
 * Fetch latest chat messages in the room (bounded at 50).
 */
export const getMessages = query({
  args: {
    roomId: v.id("rooms"),
  },
  handler: async (ctx, args) => {
    const messages = await ctx.db
      .query("chatMessages")
      .withIndex("by_roomId", (q) => q.eq("roomId", args.roomId))
      .order("desc")
      .take(50);

    return messages.reverse();
  },
});

import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireSession } from "./guests";
import { validateClue } from "../lib/game-core/clues";

/**
 * Submit a single-token clue on the caller's turn.
 */
export const submitClue = mutation({
  args: {
    roundId: v.id("rounds"),
    sessionToken: v.string(),
    clue: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const round = await ctx.db.get(args.roundId);
    if (!round) throw new Error("Round not found.");

    if (round.phase !== "clue-round") {
      throw new Error("Clues can only be submitted during the clue-round phase.");
    }

    const caller = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", round.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!caller) throw new Error("Player not found in this room.");

    // Enforce turn order
    const expectedPlayerId = round.turnOrder[round.currentTurnIndex];
    if (caller._id !== expectedPlayerId) {
      throw new Error("It is not your turn to submit a clue.");
    }

    const currentSubRound = round.clueSubRound ?? 0;

    // Check if already submitted in this sub-round
    const existingClues = await ctx.db
      .query("clues")
      .withIndex("by_roundId_and_playerId", (q) =>
        q.eq("roundId", round._id).eq("playerId", caller._id),
      )
      .collect();

    if (existingClues.some((c) => (c.subRound ?? 0) === currentSubRound)) {
      throw new Error("You have already submitted a clue this round.");
    }

    // Validate clue text (accepts single words, numbers, and letter-number combinations)
    const normalizedClue = validateClue(args.clue);

    // Reject duplicate clues within the same round (including extra clue sub-round)
    const allRoundClues = await ctx.db
      .query("clues")
      .withIndex("by_roundId", (q) => q.eq("roundId", round._id))
      .collect();

    if (allRoundClues.some((c) => c.clue === normalizedClue)) {
      throw new Error(
        `"${normalizedClue}" has already been used as a clue this round. Please choose a different clue.`,
      );
    }

    const now = Date.now();
    await ctx.db.insert("clues", {
      roundId: round._id,
      playerId: caller._id,
      playerName: caller.nickname,
      clue: normalizedClue,
      turnIndex: round.currentTurnIndex,
      subRound: currentSubRound,
      submittedAt: now,
    });

    const nextIndex = round.currentTurnIndex + 1;
    const allSubmitted = nextIndex >= round.turnOrder.length;

    if (allSubmitted) {
      // Auto-advance to discussion phase
      await ctx.db.patch(round._id, {
        currentTurnIndex: nextIndex,
        phase: "discussion",
        phaseStartedAt: now,
      });
    } else {
      await ctx.db.patch(round._id, {
        currentTurnIndex: nextIndex,
      });
    }

    return { success: true };
  },
});

/**
 * Public query for all submitted clues in a round.
 */
export const getClues = query({
  args: {
    roundId: v.id("rounds"),
  },
  handler: async (ctx, args) => {
    const clues = await ctx.db
      .query("clues")
      .withIndex("by_roundId", (q) => q.eq("roundId", args.roundId))
      .collect();

    return clues.sort(
      (a, b) => (a.subRound ?? 0) - (b.subRound ?? 0) || a.turnIndex - b.turnIndex,
    );
  },
});

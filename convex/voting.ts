import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { requireSession } from "./guests";
import { SCORING } from "../lib/game-core/types";

/**
 * Cast a vote for the suspect.
 */
export const submitVote = mutation({
  args: {
    roundId: v.id("rounds"),
    sessionToken: v.string(),
    targetId: v.id("players"),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const round = await ctx.db.get(args.roundId);
    if (!round) throw new Error("Round not found.");

    if (round.phase !== "voting") {
      throw new Error("Voting is not currently open.");
    }

    const caller = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", round.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!caller) throw new Error("Player not found in this room.");

    if (caller._id === args.targetId) {
      throw new Error("You cannot vote for yourself.");
    }

    const target = await ctx.db.get(args.targetId);
    if (!target || target.roomId !== round.roomId) {
      throw new Error("Invalid vote target.");
    }

    // Check if already voted in this revote round
    const existingVote = await ctx.db
      .query("votes")
      .withIndex("by_roundId_and_voterId", (q) =>
        q.eq("roundId", round._id).eq("voterId", caller._id),
      )
      .filter((q) => q.eq(q.field("revoteRound"), round.revoteRound))
      .unique();

    if (existingVote) {
      throw new Error("You have already cast your vote.");
    }

    const now = Date.now();
    await ctx.db.insert("votes", {
      roundId: round._id,
      voterId: caller._id,
      targetId: args.targetId,
      revoteRound: round.revoteRound,
      submittedAt: now,
    });

    // Check if all players have voted in this round
    const allPlayers = await ctx.db
      .query("players")
      .withIndex("by_roomId", (q) => q.eq("roomId", round.roomId))
      .collect();

    const currentVotes = await ctx.db
      .query("votes")
      .withIndex("by_roundId", (q) => q.eq("roundId", round._id))
      .filter((q) => q.eq(q.field("revoteRound"), round.revoteRound))
      .collect();

    if (currentVotes.length >= allPlayers.length) {
      // ─── Tally Votes ───────────────────────────────────────────────────────
      const tally: Record<string, number> = {};
      for (const vote of currentVotes) {
        tally[vote.targetId] = (tally[vote.targetId] ?? 0) + 1;
      }

      const sortedTally = Object.entries(tally)
        .map(([targetId, count]) => ({
          targetId,
          count,
        }))
        .sort((a, b) => b.count - a.count);

      const topCount = sortedTally[0].count;
      const topTied = sortedTally.filter((t) => t.count === topCount);

      if (topTied.length === 1) {
        // Clear elimination winner
        const eliminatedId = topTied[0].targetId as Id<"players">;
        const isImposter = round.imposterIds.some((id) => id === eliminatedId);

        if (!isImposter) {
          // Normal player eliminated -> Imposter escapes immediately!
          // Score calculation for imposters-win-vote
          const allClues = await ctx.db
            .query("clues")
            .withIndex("by_roundId", (q) => q.eq("roundId", round._id))
            .collect();

          const clueSubmitters = new Set(allClues.map((c) => c.playerId));
          const voters = new Set(currentVotes.map((v) => v.voterId));

          const scoreDeltas: Record<string, number> = {};
          for (const player of allPlayers) {
            let delta = 0;
            if (clueSubmitters.has(player._id)) delta += SCORING.participationClue;
            if (voters.has(player._id)) delta += SCORING.participationVote;

            const playerIsImposter = round.imposterIds.some((id) => id === player._id);
            if (playerIsImposter) {
              delta += SCORING.imposterWinEvade;
            }

            scoreDeltas[player._id] = delta;
            await ctx.db.patch(player._id, { score: player.score + delta });
          }

          const votesForDisplay = sortedTally.map((t) => ({
            targetId: t.targetId,
            targetName: allPlayers.find((p) => p._id === t.targetId)?.nickname ?? "Unknown",
            count: t.count,
          }));

          await ctx.db.patch(round._id, {
            phase: "reveal",
            eliminatedPlayerId: eliminatedId,
            result: {
              outcome: "imposters-win-vote",
              secretWord: round.secretWord,
              hintWord: round.hintWord,
              imposterId: round.imposterIds[0],
              eliminatedIsImposter: false,
              guessWasCorrect: false,
              votes: votesForDisplay,
              scoreDeltas,
            },
            phaseStartedAt: now,
          });
        } else {
          // Imposter was eliminated -> proceed to reveal where imposter gets final guess
          await ctx.db.patch(round._id, {
            phase: "reveal",
            eliminatedPlayerId: eliminatedId,
            phaseStartedAt: now,
          });
        }
      } else {
        // Tie vote
        if (round.revoteRound === 0) {
          const tiedIds = topTied.map((t) => t.targetId as Id<"players">);
          const tiedNames = tiedIds
            .map((id) => allPlayers.find((p) => p._id === id)?.nickname ?? "Unknown")
            .join(" & ");

          // Trigger Revote (increment revoteRound, stays in voting)
          await ctx.db.patch(round._id, {
            revoteRound: 1,
            tiedPlayerIds: tiedIds,
            phaseStartedAt: now,
          });

          // Announce tie in room chat
          await ctx.db.insert("chatMessages", {
            roomId: round.roomId,
            senderName: "Game",
            message: `Votes tied between ${tiedNames}! Discuss, give one more clue, or revote.`,
            isSystem: true,
            createdAt: now,
          });
        } else {
          // Double tie: Imposter wins by deadlock!
          const allClues = await ctx.db
            .query("clues")
            .withIndex("by_roundId", (q) => q.eq("roundId", round._id))
            .collect();

          const clueSubmitters = new Set(allClues.map((c) => c.playerId));
          const voters = new Set(currentVotes.map((v) => v.voterId));

          const scoreDeltas: Record<string, number> = {};
          for (const player of allPlayers) {
            let delta = 0;
            if (clueSubmitters.has(player._id)) delta += SCORING.participationClue;
            if (voters.has(player._id)) delta += SCORING.participationVote;

            const playerIsImposter = round.imposterIds.some((id) => id === player._id);
            if (playerIsImposter) {
              delta += SCORING.imposterWinEvade;
            }

            scoreDeltas[player._id] = delta;
            await ctx.db.patch(player._id, { score: player.score + delta });
          }

          const votesForDisplay = sortedTally.map((t) => ({
            targetId: t.targetId,
            targetName: allPlayers.find((p) => p._id === t.targetId)?.nickname ?? "Unknown",
            count: t.count,
          }));

          await ctx.db.patch(round._id, {
            phase: "results",
            eliminatedPlayerId: undefined,
            result: {
              outcome: "imposters-win-double-tie",
              secretWord: round.secretWord,
              hintWord: round.hintWord,
              imposterId: round.imposterIds[0],
              eliminatedIsImposter: false,
              guessWasCorrect: false,
              votes: votesForDisplay,
              scoreDeltas,
            },
            phaseStartedAt: now,
          });
        }
      }
    }

    return { success: true };
  },
});

/**
 * Public query to fetch vote tallies for display.
 */
export const getVotes = query({
  args: {
    roundId: v.id("rounds"),
  },
  handler: async (ctx, args) => {
    const round = await ctx.db.get(args.roundId);
    if (!round) return [];

    const votes = await ctx.db
      .query("votes")
      .withIndex("by_roundId", (q) => q.eq("roundId", args.roundId))
      .filter((q) => q.eq(q.field("revoteRound"), round.revoteRound))
      .collect();

    const players = await ctx.db
      .query("players")
      .withIndex("by_roomId", (q) => q.eq("roomId", round.roomId))
      .collect();

    const tally: Record<string, number> = {};
    for (const v of votes) {
      tally[v.targetId] = (tally[v.targetId] ?? 0) + 1;
    }

    return Object.entries(tally).map(([targetId, count]) => ({
      targetId,
      targetName: players.find((p) => p._id === targetId)?.nickname ?? "Unknown",
      count,
    }));
  },
});

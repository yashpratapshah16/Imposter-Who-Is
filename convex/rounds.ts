import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireSession } from "./guests";
import { selectRandomWord, getSampleWordsByPacks } from "./words";
import type { Id } from "./_generated/dataModel";
import { guessMatchesAnswer } from "../lib/game-core/validation";
import { SCORING } from "../lib/game-core/types";

/**
 * Fisher-Yates array shuffle.
 */
function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Host starts an online multiplayer round.
 */
export const startRound = mutation({
  args: {
    roomId: v.id("rooms"),
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const room = await ctx.db.get(args.roomId);
    if (!room) throw new Error("Room not found.");

    const caller = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", args.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!caller || !caller.isHost) {
      throw new Error("Only the host can start the game.");
    }

    const players = await ctx.db
      .query("players")
      .withIndex("by_roomId", (q) => q.eq("roomId", args.roomId))
      .collect();

    if (players.length < 3) {
      throw new Error(`Need at least 3 players to start (currently ${players.length}).`);
    }

    if (room.status === "lobby" && players.some((p) => !p.isReady)) {
      const notReadyCount = players.filter((p) => !p.isReady).length;
      throw new Error(
        `All players must be ready before starting (${notReadyCount} not ready).`,
      );
    }

    // 1. Pick random word from selected official + custom + uploaded packs
    const packIds = room.settings.wordPackIds.length > 0
      ? room.settings.wordPackIds
      : [room.settings.wordPackId];

    const officialPackIds = packIds.filter(
      (id) => !id.startsWith("custom:") && !id.startsWith("uploaded:"),
    );
    const customPackIds = packIds
      .filter((id) => id.startsWith("custom:"))
      .map((id) => id.slice("custom:".length));
    const uploadedPackSlugs = packIds
      .filter((id) => id.startsWith("uploaded:"))
      .map((id) => id.slice("uploaded:".length));

    const pool =
      officialPackIds.length > 0 ? [...getSampleWordsByPacks(officialPackIds)] : [];

    for (const customId of customPackIds) {
      try {
        const customPack = await ctx.db.get(customId as Id<"customWordPacks">);
        if (customPack && "entries" in customPack) {
          customPack.entries.forEach((entry, idx) => {
            pool.push({
              id: `custom-${customId}-${idx}`,
              answer: entry.answer,
              hintWord: entry.hintWord,
              aliases: entry.aliases,
              category: "custom",
              difficulty: "medium",
              locale: "en-IN",
              reviewStatus: "approved",
            });
          });
        }
      } catch {
        // Ignore invalid/deleted custom pack ID
      }
    }

    for (const slug of uploadedPackSlugs) {
      const uploadedPack = await ctx.db
        .query("uploadedWordPacks")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .unique();
      if (uploadedPack) {
        uploadedPack.entries.forEach((entry, idx) => {
          const diff =
            entry.difficulty === "medium" || entry.difficulty === "hard"
              ? entry.difficulty
              : "easy";
          pool.push({
            id: `uploaded-${slug}-${idx}`,
            answer: entry.answer,
            hintWord: entry.hintWord,
            aliases: entry.aliases,
            category: "custom",
            difficulty: diff,
            locale: "en-IN",
            reviewStatus: "approved",
          });
        });
      }
    }

    const wordEntry =
      pool.length > 0
        ? pool[Math.floor(Math.random() * pool.length)]
        : selectRandomWord(["daily-life"]);

    // 2. Select imposter(s)
    const maxImposters = Math.max(1, Math.floor((players.length - 1) / 2));
    const imposterCount = Math.min(room.settings.imposterCount, maxImposters);

    const shuffledPlayerIds = shuffle(players.map((p) => p._id));
    const imposterIdSet = new Set(shuffledPlayerIds.slice(0, imposterCount));

    // 3. Generate randomized clue turn order
    const turnOrder = shuffle(players.map((p) => p._id));

    const now = Date.now();
    const roundNumber = room.currentRoundId ? 2 : 1; // will be incremented

    // 4. Create round document
    const roundId = await ctx.db.insert("rounds", {
      roomId: room._id,
      roundNumber,
      phase: "role-reveal",
      turnOrder,
      currentTurnIndex: 0,
      revoteRound: 0,
      wordEntryId: wordEntry.id,
      secretWord: wordEntry.answer,
      hintWord: wordEntry.hintWord,
      imposterIds: Array.from(imposterIdSet),
      phaseStartedAt: now,
    });

    // 5. Create session-isolated privateRole records
    for (const player of players) {
      const isImposter = imposterIdSet.has(player._id);
      await ctx.db.insert("privateRoles", {
        roundId,
        playerId: player._id,
        guestSessionId: player.guestSessionId,
        role: isImposter ? "imposter" : "normal",
        secretWord: isImposter ? undefined : wordEntry.answer,
        imposterHint: isImposter ? wordEntry.hintWord : undefined,
        hasRevealed: false,
      });
    }

    // 6. Update room state
    await ctx.db.patch(room._id, {
      status: "in-game",
      currentRoundId: roundId,
      lastActiveAt: now,
    });

    return { roundId };
  },
});

/**
 * PRIVATE ROLE QUERY:
 * Returns strictly the caller's own role and secret word / hint!
 * Never leaks other players' roles.
 */
export const getMyRole = query({
  args: {
    roundId: v.id("rounds"),
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    let session;
    try {
      session = await requireSession(ctx, args.sessionToken);
    } catch {
      return null;
    }
    const privateRole = await ctx.db
      .query("privateRoles")
      .withIndex("by_roundId_and_guestSessionId", (q) =>
        q.eq("roundId", args.roundId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!privateRole) {
      return null;
    }

    return {
      role: privateRole.role,
      secretWord: privateRole.secretWord ?? null,
      imposterHint: privateRole.imposterHint ?? null,
      hasRevealed: privateRole.hasRevealed,
    };
  },
});

/**
 * Mark that the caller has viewed and hidden their role card.
 */
export const markRoleRevealed = mutation({
  args: {
    roundId: v.id("rounds"),
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    let session;
    try {
      session = await requireSession(ctx, args.sessionToken);
    } catch {
      return null;
    }
    const privateRole = await ctx.db
      .query("privateRoles")
      .withIndex("by_roundId_and_guestSessionId", (q) =>
        q.eq("roundId", args.roundId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!privateRole) return;
    await ctx.db.patch(privateRole._id, { hasRevealed: true });

    // Check if all players have revealed
    const allRoles = await ctx.db
      .query("privateRoles")
      .withIndex("by_roundId_and_playerId", (q) => q.eq("roundId", args.roundId))
      .collect();

    const allRevealed = allRoles.every((r) => r.hasRevealed);
    if (allRevealed) {
      const round = await ctx.db.get(args.roundId);
      if (round && round.phase === "role-reveal") {
        await ctx.db.patch(args.roundId, {
          phase: "clue-round",
          phaseStartedAt: Date.now(),
        });
      }
    }
  },
});

/**
 * Advance from role-reveal to clue-round (host can also advance manually).
 */
export const advanceToClueRound = mutation({
  args: {
    roundId: v.id("rounds"),
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const round = await ctx.db.get(args.roundId);
    if (!round) throw new Error("Round not found.");

    const caller = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", round.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!caller || !caller.isHost) {
      throw new Error("Only the host can advance the phase.");
    }

    if (round.phase !== "role-reveal") {
      throw new Error("Invalid phase transition.");
    }

    await ctx.db.patch(args.roundId, {
      phase: "clue-round",
      phaseStartedAt: Date.now(),
    });
  },
});

/**
 * Advance from clue-round to discussion.
 */
export const advanceToDiscussion = mutation({
  args: {
    roundId: v.id("rounds"),
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const round = await ctx.db.get(args.roundId);
    if (!round) throw new Error("Round not found.");

    const caller = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", round.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!caller || !caller.isHost) {
      throw new Error("Only the host can advance the phase.");
    }

    await ctx.db.patch(args.roundId, {
      phase: "discussion",
      phaseStartedAt: Date.now(),
    });
  },
});

/**
 * Advance from discussion to voting.
 */
export const advanceToVoting = mutation({
  args: {
    roundId: v.id("rounds"),
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const round = await ctx.db.get(args.roundId);
    if (!round) throw new Error("Round not found.");

    const caller = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", round.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!caller || !caller.isHost) {
      throw new Error("Only the host can advance the phase.");
    }

    await ctx.db.patch(args.roundId, {
      phase: "voting",
      phaseStartedAt: Date.now(),
    });
  },
});

/**
 * Reopen discussion phase after a tied vote (host only).
 */
export const reopenDiscussion = mutation({
  args: {
    roundId: v.id("rounds"),
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const round = await ctx.db.get(args.roundId);
    if (!round) throw new Error("Round not found.");

    const caller = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", round.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!caller || !caller.isHost) {
      throw new Error("Only the host can reopen discussion.");
    }

    if (round.phase !== "voting" || round.revoteRound === 0) {
      throw new Error("Discussion can only be reopened after a tied vote.");
    }

    await ctx.db.patch(args.roundId, {
      phase: "discussion",
      phaseStartedAt: Date.now(),
    });
  },
});

/**
 * Start one extra clue sub-round for the same secret word after a tied vote (host only).
 */
export const startExtraClueSubRound = mutation({
  args: {
    roundId: v.id("rounds"),
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const round = await ctx.db.get(args.roundId);
    if (!round) throw new Error("Round not found.");

    const caller = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", round.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!caller || !caller.isHost) {
      throw new Error("Only the host can start an extra clue round.");
    }

    if (round.revoteRound === 0 || (round.clueSubRound ?? 0) > 0) {
      throw new Error("Only one extra clue sub-round is allowed per tie.");
    }

    if (round.phase !== "voting" && round.phase !== "discussion") {
      throw new Error("Extra clue round can only be started during tie-breaker voting or discussion.");
    }

    await ctx.db.patch(args.roundId, {
      phase: "clue-round",
      clueSubRound: 1,
      currentTurnIndex: 0,
      phaseStartedAt: Date.now(),
    });
  },
});

/**
 * Advance from reveal to results when a normal player was eliminated (host only).
 */
export const advanceToResults = mutation({
  args: {
    roundId: v.id("rounds"),
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const round = await ctx.db.get(args.roundId);
    if (!round) throw new Error("Round not found.");

    const caller = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", round.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!caller || !caller.isHost) {
      throw new Error("Only the host can advance to results.");
    }

    if (round.phase !== "reveal" || !round.result) {
      throw new Error("Results are not ready yet.");
    }

    await ctx.db.patch(args.roundId, {
      phase: "results",
      phaseStartedAt: Date.now(),
    });
  },
});

/**
 * Advance to imposter-guess phase if the eliminated player is an imposter.
 */
export const advanceToImposterGuess = mutation({
  args: {
    roundId: v.id("rounds"),
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    await requireSession(ctx, args.sessionToken);
    const round = await ctx.db.get(args.roundId);
    if (!round) throw new Error("Round not found.");

    if (round.phase !== "reveal") {
      throw new Error("Can only advance to guess from reveal phase.");
    }

    await ctx.db.patch(args.roundId, {
      phase: "imposter-guess",
      phaseStartedAt: Date.now(),
    });
  },
});

/**
 * Imposter submits their final guess.
 */
export const submitImposterGuess = mutation({
  args: {
    roundId: v.id("rounds"),
    sessionToken: v.string(),
    guess: v.union(v.string(), v.null()),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const round = await ctx.db.get(args.roundId);
    if (!round) throw new Error("Round not found.");

    const caller = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", round.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!caller) throw new Error("Player not found.");

    const isImposter = round.imposterIds.some((id) => id === caller._id);
    if (!isImposter) {
      throw new Error("Only the caught imposter can submit a final guess.");
    }

    // Evaluate guess
    const guessWasCorrect =
      args.guess !== null &&
      guessMatchesAnswer(args.guess, round.secretWord, []);

    const outcome = guessWasCorrect ? "imposters-win-guess" : "players-win";

    // Score calculation
    const allPlayers = await ctx.db
      .query("players")
      .withIndex("by_roomId", (q) => q.eq("roomId", round.roomId))
      .collect();

    const allClues = await ctx.db
      .query("clues")
      .withIndex("by_roundId", (q) => q.eq("roundId", round._id))
      .collect();

    const allVotes = await ctx.db
      .query("votes")
      .withIndex("by_roundId", (q) => q.eq("roundId", round._id))
      .collect();

    const clueSubmitters = new Set(allClues.map((c) => c.playerId));
    const voters = new Set(allVotes.map((v) => v.voterId));

    const scoreDeltas: Record<string, number> = {};
    for (const player of allPlayers) {
      let delta = 0;
      if (clueSubmitters.has(player._id)) delta += SCORING.participationClue;
      if (voters.has(player._id)) delta += SCORING.participationVote;

      const playerIsImposter = round.imposterIds.some((id) => id === player._id);
      if (outcome === "imposters-win-guess" && playerIsImposter) {
        delta += SCORING.imposterWinGuess;
      } else if (outcome === "players-win" && !playerIsImposter) {
        delta += SCORING.normalPlayerWin;
      }

      scoreDeltas[player._id] = delta;
      await ctx.db.patch(player._id, { score: player.score + delta });
    }

    // Tally votes for display
    const tallyMap: Record<string, number> = {};
    for (const v of allVotes) {
      tallyMap[v.targetId] = (tallyMap[v.targetId] ?? 0) + 1;
    }
    const votesTally = Object.entries(tallyMap).map(([targetId, count]) => ({
      targetId,
      targetName: allPlayers.find((p) => p._id === targetId)?.nickname ?? "Unknown",
      count,
    }));

    await ctx.db.patch(args.roundId, {
      phase: "results",
      imposterGuess: args.guess ?? undefined,
      result: {
        outcome,
        secretWord: round.secretWord,
        hintWord: round.hintWord,
        imposterId: round.imposterIds[0],
        eliminatedIsImposter: true,
        guessWasCorrect,
        votes: votesTally,
        scoreDeltas,
      },
      phaseStartedAt: Date.now(),
    });
  },
});

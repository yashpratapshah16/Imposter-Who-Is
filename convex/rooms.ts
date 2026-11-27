import { internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { ensureSession, requireSession } from "./guests";
import type { Doc, Id } from "./_generated/dataModel";

const CODE_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function generateRoomCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    const idx = Math.floor(Math.random() * CODE_CHARS.length);
    code += CODE_CHARS[idx];
  }
  return code;
}

const DEFAULT_SETTINGS = {
  imposterCount: 1,
  wordPackId: "daily-life",
  wordPackIds: ["daily-life"],
  discussionSeconds: 0,
  revealTimeout: false,
};

/**
 * Create a new room with the calling guest as host.
 */
export const createRoom = mutation({
  args: {
    sessionToken: v.string(),
    hostNickname: v.string(),
    settings: v.optional(
      v.object({
        imposterCount: v.number(),
        wordPackId: v.string(),
        wordPackIds: v.array(v.string()),
        discussionSeconds: v.number(),
        revealTimeout: v.boolean(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const session = await ensureSession(ctx, args.sessionToken);
    const trimmedNick = args.hostNickname.trim();
    if (trimmedNick.length === 0 || trimmedNick.length > 20) {
      throw new Error("Nickname must be between 1 and 20 characters.");
    }

    // Generate unique room code
    let roomCode = generateRoomCode();
    for (let attempts = 0; attempts < 5; attempts++) {
      const existing = await ctx.db
        .query("rooms")
        .withIndex("by_roomCode", (q) => q.eq("roomCode", roomCode))
        .unique();
      if (!existing) break;
      roomCode = generateRoomCode();
    }

    const now = Date.now();
    const settings = args.settings ?? DEFAULT_SETTINGS;

    const roomId = await ctx.db.insert("rooms", {
      roomCode,
      status: "lobby",
      settings,
      lastActiveAt: now,
    });

    const hostPlayerId = await ctx.db.insert("players", {
      roomId,
      guestSessionId: session._id,
      nickname: trimmedNick,
      isHost: true,
      isReady: true,
      score: 0,
      connectionStatus: "connected",
      joinedAt: now,
    });

    await ctx.db.patch(roomId, { hostPlayerId });

    return { roomCode, roomId, playerId: hostPlayerId };
  },
});

/**
 * Join an existing room using room code and nickname.
 */
export const joinRoom = mutation({
  args: {
    sessionToken: v.string(),
    roomCode: v.string(),
    nickname: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await ensureSession(ctx, args.sessionToken);
    const code = args.roomCode.trim().toUpperCase();
    const trimmedNick = args.nickname.trim();

    if (trimmedNick.length === 0 || trimmedNick.length > 20) {
      throw new Error("Nickname must be between 1 and 20 characters.");
    }

    const room = await ctx.db
      .query("rooms")
      .withIndex("by_roomCode", (q) => q.eq("roomCode", code))
      .unique();

    if (!room) {
      throw new Error(`Room "${code}" not found.`);
    }

    if (room.status === "closed") {
      throw new Error("This room has ended.");
    }

    // Check if player already in room with this session (reconnecting)
    const existingPlayer = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", room._id).eq("guestSessionId", session._id),
      )
      .unique();

    const now = Date.now();
    if (existingPlayer) {
      await ctx.db.patch(existingPlayer._id, {
        connectionStatus: "connected",
        nickname: trimmedNick,
      });
      await ctx.db.patch(room._id, { lastActiveAt: now });
      return {
        roomCode: room.roomCode,
        roomId: room._id,
        playerId: existingPlayer._id,
        isHost: existingPlayer.isHost,
      };
    }

    // New player joining — reject if already in-game
    if (room.status === "in-game") {
      throw new Error("Game is currently in progress. Please wait for the next round.");
    }

    // Check capacity
    const currentPlayers = await ctx.db
      .query("players")
      .withIndex("by_roomId", (q) => q.eq("roomId", room._id))
      .collect();

    if (currentPlayers.length >= 10) {
      throw new Error("Room is full (maximum 10 players).");
    }

    const playerId = await ctx.db.insert("players", {
      roomId: room._id,
      guestSessionId: session._id,
      nickname: trimmedNick,
      isHost: false,
      isReady: false,
      score: 0,
      connectionStatus: "connected",
      joinedAt: now,
    });

    await ctx.db.patch(room._id, { lastActiveAt: now });

    return {
      roomCode: room.roomCode,
      roomId: room._id,
      playerId,
      isHost: false,
    };
  },
});

/**
 * Public room query for lobby and live state.
 * NEVER returns secret words or player roles!
 */
export const getRoom = query({
  args: {
    roomCode: v.string(),
    sessionToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const code = args.roomCode.trim().toUpperCase();
    const room = await ctx.db
      .query("rooms")
      .withIndex("by_roomCode", (q) => q.eq("roomCode", code))
      .unique();

    if (!room) {
      return null;
    }

    // Fetch players (bounded at max 10)
    const players = await ctx.db
      .query("players")
      .withIndex("by_roomId", (q) => q.eq("roomId", room._id))
      .collect();

    // Identify current caller
    let callerPlayer: Doc<"players"> | null = null;
    if (args.sessionToken) {
      try {
        const session = await requireSession(ctx, args.sessionToken);
        callerPlayer =
          players.find((p) => p.guestSessionId === session._id) ?? null;
      } catch {
        // Unauthenticated or invalid token — view as spectator
      }
    }

    // Fetch active round if present
    let currentRound = null;
    if (room.currentRoundId) {
      const roundDoc = await ctx.db.get(room.currentRoundId);
      if (roundDoc) {
        // Redact secrets unless phase is "results"
        const isResultsPhase = roundDoc.phase === "results";
        const canRevealEliminated =
          roundDoc.phase === "reveal" ||
          roundDoc.phase === "imposter-guess" ||
          isResultsPhase;

        // Check if caller has already voted in the current voting round
        let callerHasVoted = false;
        if (roundDoc.phase === "voting" && callerPlayer) {
          const existingVotes = await ctx.db
            .query("votes")
            .withIndex("by_roundId_and_voterId", (q) =>
              q.eq("roundId", roundDoc._id).eq("voterId", callerPlayer._id),
            )
            .collect();
          callerHasVoted = existingVotes.some(
            (v) => v.revoteRound === roundDoc.revoteRound,
          );
        }

        currentRound = {
          _id: roundDoc._id,
          roundNumber: roundDoc.roundNumber,
          phase: roundDoc.phase,
          turnOrder: roundDoc.turnOrder,
          currentTurnIndex: roundDoc.currentTurnIndex,
          clueSubRound: roundDoc.clueSubRound ?? 0,
          revoteRound: roundDoc.revoteRound,
          tiedPlayerIds: roundDoc.tiedPlayerIds ?? [],
          callerHasVoted,
          eliminatedPlayerId: roundDoc.eliminatedPlayerId ?? null,
          eliminatedIsImposter:
            canRevealEliminated && roundDoc.eliminatedPlayerId
              ? roundDoc.imposterIds.includes(roundDoc.eliminatedPlayerId)
              : null,
          result: roundDoc.result ?? null,
          // Only reveal secret words if round is over
          secretWord: isResultsPhase ? roundDoc.secretWord : null,
          hintWord: isResultsPhase ? roundDoc.hintWord : null,
          imposterIds: isResultsPhase ? roundDoc.imposterIds : null,
          phaseStartedAt: roundDoc.phaseStartedAt,
          phaseDeadline: roundDoc.phaseDeadline ?? null,
        };
      }
    }

    // Resolve display names for any custom or uploaded packs in room settings
    const customPackNames: Record<string, string> = {};
    for (const packId of room.settings.wordPackIds) {
      if (packId.startsWith("custom:")) {
        const rawId = packId.slice("custom:".length);
        try {
          const customPack = await ctx.db.get(rawId as Id<"customWordPacks">);
          if (customPack && "name" in customPack) {
            customPackNames[packId] = customPack.name;
          }
        } catch {
          // Ignore invalid/deleted custom pack ID
        }
      } else if (packId.startsWith("uploaded:")) {
        const slug = packId.slice("uploaded:".length);
        const uploadedPack = await ctx.db
          .query("uploadedWordPacks")
          .withIndex("by_slug", (q) => q.eq("slug", slug))
          .unique();
        if (uploadedPack) {
          customPackNames[packId] = uploadedPack.name;
        }
      }
    }

    return {
      roomId: room._id,
      roomCode: room.roomCode,
      status: room.status,
      settings: room.settings,
      customPackNames,
      hostPlayerId: room.hostPlayerId ?? null,
      players: players.map((p) => ({
        _id: p._id,
        nickname: p.nickname,
        isHost: p.isHost,
        isReady: p.isReady,
        score: p.score,
        connectionStatus: p.connectionStatus,
      })),
      currentRound,
      caller: callerPlayer
        ? {
            playerId: callerPlayer._id,
            isHost: callerPlayer.isHost,
            isReady: callerPlayer.isReady,
          }
        : null,
    };
  },
});

/**
 * Toggle player ready status in lobby.
 */
export const toggleReady = mutation({
  args: {
    roomId: v.id("rooms"),
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const player = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", args.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!player) {
      throw new Error("Player not found in this room.");
    }

    await ctx.db.patch(player._id, { isReady: !player.isReady });
  },
});

/**
 * Host updates room settings in lobby.
 */
export const updateSettings = mutation({
  args: {
    roomId: v.id("rooms"),
    sessionToken: v.string(),
    settings: v.object({
      imposterCount: v.number(),
      wordPackId: v.string(),
      wordPackIds: v.array(v.string()),
      discussionSeconds: v.number(),
      revealTimeout: v.boolean(),
    }),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const player = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", args.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!player || !player.isHost) {
      throw new Error("Only the host can update room settings.");
    }

    await ctx.db.patch(args.roomId, {
      settings: args.settings,
      lastActiveAt: Date.now(),
    });
  },
});

/**
 * Delete all records belonging to a single round (privateRoles, clues, votes, round doc).
 */
async function deleteRoundData(ctx: MutationCtx, roundId: Id<"rounds">) {
  const roles = await ctx.db
    .query("privateRoles")
    .withIndex("by_roundId_and_playerId", (q) => q.eq("roundId", roundId))
    .collect();
  for (const r of roles) {
    await ctx.db.delete(r._id);
  }

  const clues = await ctx.db
    .query("clues")
    .withIndex("by_roundId", (q) => q.eq("roundId", roundId))
    .collect();
  for (const c of clues) {
    await ctx.db.delete(c._id);
  }

  const votes = await ctx.db
    .query("votes")
    .withIndex("by_roundId", (q) => q.eq("roundId", roundId))
    .collect();
  for (const vt of votes) {
    await ctx.db.delete(vt._id);
  }

  await ctx.db.delete(roundId);
}

/**
 * Delete ALL data associated with a room (rounds, roles, clues, votes, chat, players, room).
 */
async function deleteRoomCompletely(ctx: MutationCtx, roomId: Id<"rooms">) {
  const messages = await ctx.db
    .query("chatMessages")
    .withIndex("by_roomId", (q) => q.eq("roomId", roomId))
    .collect();
  for (const m of messages) {
    await ctx.db.delete(m._id);
  }

  const rounds = await ctx.db
    .query("rounds")
    .withIndex("by_roomId", (q) => q.eq("roomId", roomId))
    .collect();
  for (const round of rounds) {
    await deleteRoundData(ctx, round._id);
  }

  const players = await ctx.db
    .query("players")
    .withIndex("by_roomId", (q) => q.eq("roomId", roomId))
    .collect();
  for (const p of players) {
    await ctx.db.delete(p._id);
  }

  await ctx.db.delete(roomId);
}

/**
 * Delete all data related to a specific player across the room (roles, clues, votes, chat, player doc).
 */
async function deletePlayerData(
  ctx: MutationCtx,
  roomId: Id<"rooms">,
  playerId: Id<"players">,
) {
  const rounds = await ctx.db
    .query("rounds")
    .withIndex("by_roomId", (q) => q.eq("roomId", roomId))
    .collect();

  for (const round of rounds) {
    const roles = await ctx.db
      .query("privateRoles")
      .withIndex("by_roundId_and_playerId", (q) =>
        q.eq("roundId", round._id).eq("playerId", playerId),
      )
      .collect();
    for (const r of roles) {
      await ctx.db.delete(r._id);
    }

    const clues = await ctx.db
      .query("clues")
      .withIndex("by_roundId_and_playerId", (q) =>
        q.eq("roundId", round._id).eq("playerId", playerId),
      )
      .collect();
    for (const c of clues) {
      await ctx.db.delete(c._id);
    }

    const votes = await ctx.db
      .query("votes")
      .withIndex("by_roundId", (q) => q.eq("roundId", round._id))
      .collect();
    for (const vt of votes) {
      if (vt.voterId === playerId || vt.targetId === playerId) {
        await ctx.db.delete(vt._id);
      }
    }
  }

  const messages = await ctx.db
    .query("chatMessages")
    .withIndex("by_roomId", (q) => q.eq("roomId", roomId))
    .collect();
  for (const m of messages) {
    if (m.playerId === playerId) {
      await ctx.db.delete(m._id);
    }
  }

  await ctx.db.delete(playerId);
}

const DISCONNECT_GRACE_MS = 8000;

/**
 * Shared cleanup when a player permanently leaves or times out after closing their tab.
 */
async function removePlayerAndCleanup(
  ctx: MutationCtx,
  room: Doc<"rooms">,
  player: Doc<"players">,
): Promise<{ left: boolean; roomDeleted: boolean }> {
  const now = Date.now();

  await deletePlayerData(ctx, room._id, player._id);

  const remaining = await ctx.db
    .query("players")
    .withIndex("by_roomId", (q) => q.eq("roomId", room._id))
    .collect();

  if (remaining.length === 0) {
    await deleteRoomCompletely(ctx, room._id);
    return { left: true, roomDeleted: true };
  }

  if (player.isHost) {
    const nextHost = remaining.slice().sort((a, b) => a.joinedAt - b.joinedAt)[0];
    await ctx.db.patch(nextHost._id, { isHost: true, isReady: true });
    await ctx.db.patch(room._id, {
      hostPlayerId: nextHost._id,
      lastActiveAt: now,
    });
  } else {
    await ctx.db.patch(room._id, { lastActiveAt: now });
  }

  if (room.status === "in-game" && room.currentRoundId) {
    const round = await ctx.db.get(room.currentRoundId);
    if (round && round.phase !== "results") {
      const remainingImposters = round.imposterIds.filter(
        (id) => id !== player._id,
      );

      if (remaining.length < 3 || remainingImposters.length === 0) {
        await deleteRoundData(ctx, round._id);
        await ctx.db.patch(room._id, {
          status: "lobby",
          currentRoundId: undefined,
          lastActiveAt: now,
        });
        await ctx.db.insert("chatMessages", {
          roomId: room._id,
          senderName: "Game",
          message: `${player.nickname} left the game. Round stopped — scores unchanged.`,
          isSystem: true,
          createdAt: now,
        });
      } else {
        const leavingTurnIdx = round.turnOrder.indexOf(player._id);
        const newTurnOrder = round.turnOrder.filter((id) => id !== player._id);
        let newTurnIndex = round.currentTurnIndex;
        if (leavingTurnIdx !== -1 && leavingTurnIdx < round.currentTurnIndex) {
          newTurnIndex = Math.max(0, newTurnIndex - 1);
        }
        newTurnIndex = Math.min(newTurnIndex, newTurnOrder.length);

        const newTiedPlayerIds = round.tiedPlayerIds?.filter(
          (id) => id !== player._id,
        );

        await ctx.db.patch(round._id, {
          turnOrder: newTurnOrder,
          currentTurnIndex: newTurnIndex,
          imposterIds: remainingImposters,
          tiedPlayerIds: newTiedPlayerIds,
        });

        if (round.phase === "role-reveal") {
          const remainingRoles = await ctx.db
            .query("privateRoles")
            .withIndex("by_roundId_and_playerId", (q) => q.eq("roundId", round._id))
            .collect();
          if (remainingRoles.length > 0 && remainingRoles.every((r) => r.hasRevealed)) {
            await ctx.db.patch(round._id, {
              phase: "clue-round",
              phaseStartedAt: now,
            });
          }
        } else if (round.phase === "clue-round") {
          if (newTurnIndex >= newTurnOrder.length) {
            await ctx.db.patch(round._id, {
              phase: "discussion",
              phaseStartedAt: now,
            });
          }
        }
      }
    }
  }

  return { left: true, roomDeleted: false };
}

/**
 * Explicitly leave a room immediately (Leave button).
 */
export const leaveRoom = mutation({
  args: {
    roomId: v.id("rooms"),
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const player = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", args.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!player) return { left: false, roomDeleted: false };

    const room = await ctx.db.get(args.roomId);
    if (!room) return { left: false, roomDeleted: false };

    return await removePlayerAndCleanup(ctx, room, player);
  },
});

/**
 * Host removes (kicks) a player from the lobby and deletes their data.
 */
export const kickPlayer = mutation({
  args: {
    roomId: v.id("rooms"),
    sessionToken: v.string(),
    targetPlayerId: v.id("players"),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const caller = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", args.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!caller || !caller.isHost) {
      throw new Error("Only the host can remove players.");
    }

    if (caller._id === args.targetPlayerId) {
      throw new Error("You cannot remove yourself. Use Leave Room instead.");
    }

    const target = await ctx.db.get(args.targetPlayerId);
    if (!target || target.roomId !== args.roomId) {
      throw new Error("Player not found in this room.");
    }

    await deletePlayerData(ctx, args.roomId, target._id);

    const now = Date.now();
    await ctx.db.patch(args.roomId, { lastActiveAt: now });
    await ctx.db.insert("chatMessages", {
      roomId: args.roomId,
      senderName: "Game",
      message: `${target.nickname} was removed from the room by the host.`,
      isSystem: true,
      createdAt: now,
    });

    return { kicked: true };
  },
});

/**
 * Mark a player as temporarily disconnected (e.g. pagehide on refresh or tab close)
 * and schedule cleanup after DISCONNECT_GRACE_MS if they do not reconnect.
 */
export const markDisconnected = mutation({
  args: {
    roomId: v.id("rooms"),
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const player = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", args.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!player) return { scheduled: false };

    const disconnectedAt = Date.now();
    await ctx.db.patch(player._id, {
      connectionStatus: "disconnected",
      disconnectedAt,
    });

    await ctx.scheduler.runAfter(
      DISCONNECT_GRACE_MS,
      internal.rooms.finalizeDisconnectLeave,
      {
        roomId: args.roomId,
        playerId: player._id,
        disconnectedAt,
      },
    );

    return { scheduled: true };
  },
});

/**
 * Reconnect a player after page refresh, cancelling any pending disconnect leave.
 */
export const reconnectPlayer = mutation({
  args: {
    roomId: v.id("rooms"),
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await requireSession(ctx, args.sessionToken);
    const player = await ctx.db
      .query("players")
      .withIndex("by_roomId_and_guestSessionId", (q) =>
        q.eq("roomId", args.roomId).eq("guestSessionId", session._id),
      )
      .unique();

    if (!player) return { reconnected: false };

    if (player.connectionStatus !== "connected" || player.disconnectedAt !== undefined) {
      await ctx.db.patch(player._id, {
        connectionStatus: "connected",
        disconnectedAt: undefined,
      });
    }

    return { reconnected: true };
  },
});

/**
 * Internal scheduled job: removes player only if they are still disconnected
 * from the exact same disconnect event (i.e. tab was closed, not refreshed).
 */
export const finalizeDisconnectLeave = internalMutation({
  args: {
    roomId: v.id("rooms"),
    playerId: v.id("players"),
    disconnectedAt: v.number(),
  },
  handler: async (ctx, args) => {
    const player = await ctx.db.get(args.playerId);
    if (
      !player ||
      player.connectionStatus !== "disconnected" ||
      player.disconnectedAt !== args.disconnectedAt
    ) {
      return;
    }

    const room = await ctx.db.get(args.roomId);
    if (!room) return;

    await removePlayerAndCleanup(ctx, room, player);
  },
});

import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // ─── Guest Sessions ────────────────────────────────────────────────────────
  guestSessions: defineTable({
    tokenHash: v.string(), // SHA-256 hash of client's session secret
    createdAt: v.number(),
    lastSeenAt: v.number(),
  }).index("by_tokenHash", ["tokenHash"]),

  // ─── Rooms ─────────────────────────────────────────────────────────────────
  rooms: defineTable({
    roomCode: v.string(), // 4-6 uppercase alphanumeric code
    hostPlayerId: v.optional(v.id("players")),
    status: v.union(
      v.literal("lobby"),
      v.literal("in-game"),
      v.literal("closed"),
    ),
    settings: v.object({
      imposterCount: v.number(),
      wordPackId: v.string(),
      wordPackIds: v.array(v.string()),
      discussionSeconds: v.number(),
      revealTimeout: v.boolean(),
    }),
    currentRoundId: v.optional(v.id("rounds")),
    lastActiveAt: v.number(),
  }).index("by_roomCode", ["roomCode"]),

  // ─── Players in Room ───────────────────────────────────────────────────────
  players: defineTable({
    roomId: v.id("rooms"),
    guestSessionId: v.id("guestSessions"),
    nickname: v.string(),
    isHost: v.boolean(),
    isReady: v.boolean(),
    score: v.number(),
    connectionStatus: v.union(
      v.literal("connected"),
      v.literal("disconnected"),
    ),
    disconnectedAt: v.optional(v.number()),
    joinedAt: v.number(),
  })
    .index("by_roomId", ["roomId"])
    .index("by_roomId_and_guestSessionId", ["roomId", "guestSessionId"])
    .index("by_guestSessionId", ["guestSessionId"]),

  // ─── Rounds ────────────────────────────────────────────────────────────────
  rounds: defineTable({
    roomId: v.id("rooms"),
    roundNumber: v.number(),
    phase: v.union(
      v.literal("lobby"),
      v.literal("role-reveal"),
      v.literal("clue-round"),
      v.literal("discussion"),
      v.literal("voting"),
      v.literal("reveal"),
      v.literal("imposter-guess"),
      v.literal("results"),
    ),
    turnOrder: v.array(v.id("players")),
    currentTurnIndex: v.number(),
    clueSubRound: v.optional(v.number()),
    revoteRound: v.number(),
    tiedPlayerIds: v.optional(v.array(v.id("players"))),
    wordEntryId: v.string(),
    secretWord: v.string(), // Server-side; never exposed to clients until results
    hintWord: v.string(),   // Server-side
    imposterIds: v.array(v.id("players")),
    eliminatedPlayerId: v.optional(v.id("players")),
    imposterGuess: v.optional(v.string()),
    result: v.optional(
      v.object({
        outcome: v.string(),
        secretWord: v.string(),
        hintWord: v.string(),
        imposterId: v.string(),
        eliminatedIsImposter: v.boolean(),
        guessWasCorrect: v.boolean(),
        votes: v.array(
          v.object({
            targetId: v.string(),
            targetName: v.string(),
            count: v.number(),
          }),
        ),
        scoreDeltas: v.record(v.string(), v.number()),
      }),
    ),
    phaseStartedAt: v.number(),
    phaseDeadline: v.optional(v.number()),
  }).index("by_roomId", ["roomId"]),

  // ─── Private Roles (Session-Isolated) ──────────────────────────────────────
  // Only accessible via authorized private query; never exposed in public rooms
  privateRoles: defineTable({
    roundId: v.id("rounds"),
    playerId: v.id("players"),
    guestSessionId: v.id("guestSessions"),
    role: v.union(v.literal("normal"), v.literal("imposter")),
    secretWord: v.optional(v.string()),  // present only if normal
    imposterHint: v.optional(v.string()), // present only if imposter
    hasRevealed: v.boolean(),
  })
    .index("by_roundId_and_playerId", ["roundId", "playerId"])
    .index("by_roundId_and_guestSessionId", ["roundId", "guestSessionId"]),

  // ─── Clues ─────────────────────────────────────────────────────────────────
  clues: defineTable({
    roundId: v.id("rounds"),
    playerId: v.id("players"),
    playerName: v.string(),
    clue: v.string(),
    turnIndex: v.number(),
    subRound: v.optional(v.number()),
    submittedAt: v.number(),
  })
    .index("by_roundId", ["roundId"])
    .index("by_roundId_and_playerId", ["roundId", "playerId"]),

  // ─── Votes ─────────────────────────────────────────────────────────────────
  votes: defineTable({
    roundId: v.id("rounds"),
    voterId: v.id("players"),
    targetId: v.id("players"),
    revoteRound: v.number(),
    submittedAt: v.number(),
  })
    .index("by_roundId", ["roundId"])
    .index("by_roundId_and_voterId", ["roundId", "voterId"]),

  // ─── Realtime Chat ─────────────────────────────────────────────────────────
  chatMessages: defineTable({
    roomId: v.id("rooms"),
    playerId: v.optional(v.id("players")),
    senderName: v.string(),
    message: v.string(),
    isSystem: v.boolean(),
    createdAt: v.number(),
  }).index("by_roomId", ["roomId"]),

  // ─── Custom Word Packs ─────────────────────────────────────────────────────
  customWordPacks: defineTable({
    ownerSessionId: v.id("guestSessions"),
    name: v.string(),
    description: v.optional(v.string()),
    entries: v.array(
      v.object({
        answer: v.string(),
        hintWord: v.string(),
        aliases: v.array(v.string()),
      }),
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_ownerSessionId", ["ownerSessionId"]),

  // ─── Admin Uploaded Word Packs ─────────────────────────────────────────────
  uploadedWordPacks: defineTable({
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
    updatedAt: v.number(),
  }).index("by_slug", ["slug"]),
});

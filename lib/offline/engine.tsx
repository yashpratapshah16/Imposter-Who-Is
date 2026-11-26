/**
 * lib/offline/engine.ts
 *
 * Offline game state manager.
 * Wraps the pure game-core functions with React context and useReducer.
 * Memory-only persistence (MVP scope).
 */

"use client";

import {
  createContext,
  useContext,
  useReducer,
  useCallback,
  type ReactNode,
} from "react";
import type { GameState, GameSettings, WordEntry } from "@/lib/game-core/types";
import { GameError } from "@/lib/game-core/types";
import { transitionTo, allCluesSubmitted, allVotesSubmitted } from "@/lib/game-core/stateMachine";
import { assignRoles, generateTurnOrder, validatePlayerCount } from "@/lib/game-core/roles";
import { submitClue } from "@/lib/game-core/clues";
import { submitVote, resolveVote, applyVoteOutcome } from "@/lib/game-core/voting";
import { buildRoundResult, applyScoreDeltas } from "@/lib/game-core/scoring";
import { selectWord } from "@/lib/game-core/roles";
import { getSampleWordsByPacks } from "@/lib/offline/sampleWords";

// ─── Initial State ──────────────────────────────────────────────────────────

function buildOfflinePool(settings: GameSettings): WordEntry[] {
  const packIds =
    settings.wordPackIds && settings.wordPackIds.length > 0
      ? settings.wordPackIds
      : [settings.wordPackId];

  const officialIds = packIds.filter(
    (id) => !id.startsWith("custom:") && !id.startsWith("uploaded:"),
  );

  const pool: WordEntry[] = [
    ...(officialIds.length > 0 ? getSampleWordsByPacks(officialIds) : []),
    ...(settings.customWordPool ?? []),
  ];

  return pool.length > 0 ? pool : getSampleWordsByPacks(["daily-life"]);
}

function makeInitialState(settings: GameSettings): GameState {
  return {
    phase: "lobby",
    players: [],
    turnOrder: [],
    currentTurnIndex: 0,
    clues: [],
    votes: [],
    revoteRound: 0,
    eliminatedPlayerId: null,
    result: null,
    settings,
    roundNumber: 0,
    wordEntry: null,
    systemMessage: null,
  };
}

const DEFAULT_SETTINGS: GameSettings = {
  imposterCount: 1,
  wordPackId: "daily-life",
  wordPackIds: ["daily-life"],
  discussionSeconds: 0,
  revealTimeout: false,
};

// ─── Action Types ───────────────────────────────────────────────────────────

type Action =
  | { type: "SET_PLAYERS"; players: { id: string; name: string }[] }
  | { type: "UPDATE_SETTINGS"; settings: Partial<GameSettings> }
  | { type: "START_ROUND" }
  | { type: "REVEAL_ROLE"; playerId: string }
  | { type: "ADVANCE_TO_CLUE_ROUND" }
  | { type: "SUBMIT_CLUE"; playerId: string; clue: string }
  | { type: "ADVANCE_TO_DISCUSSION" }
  | { type: "ADVANCE_TO_VOTING" }
  | { type: "SUBMIT_VOTE"; voterId: string; targetId: string }
  | { type: "RESOLVE_VOTES" }
  | { type: "ADVANCE_TO_IMPOSTER_GUESS" }
  | { type: "ADVANCE_TO_RESULTS"; imposterGuess: string | null }
  | { type: "CLEAR_MESSAGE" }
  | { type: "PLAY_AGAIN" }
  | { type: "RESET" };

// ─── Reducer ────────────────────────────────────────────────────────────────

function reducer(state: GameState, action: Action): GameState {
  try {
    switch (action.type) {
      case "SET_PLAYERS": {
        const players = action.players.map((p) => ({
          id: p.id,
          name: p.name,
          hasRevealed: false,
          hasSubmittedClue: false,
          hasVoted: false,
          isEliminated: false,
          score: state.players.find((sp) => sp.id === p.id)?.score ?? 0,
        }));
        return { ...state, players };
      }

      case "UPDATE_SETTINGS":
        return { ...state, settings: { ...state.settings, ...action.settings } };

      case "START_ROUND": {
        validatePlayerCount(state.players, state.settings);

        // Select word from configured official + custom/uploaded packs
        const pool = buildOfflinePool(state.settings);
        const wordEntry = selectWord(pool);

        // Assign roles
        const assignedPlayers = assignRoles(
          state.players,
          wordEntry,
          state.settings.imposterCount,
        );

        // Generate turn order
        const turnOrder = generateTurnOrder(assignedPlayers);

        const nextState = transitionTo(state, "role-reveal");
        return {
          ...nextState,
          players: assignedPlayers,
          wordEntry,
          turnOrder,
          roundNumber: state.roundNumber + 1,
        };
      }

      case "REVEAL_ROLE": {
        if (state.phase !== "role-reveal") return state;
        const player = state.players.find((p) => p.id === action.playerId);
        if (!player || player.hasRevealed) return state;
        return {
          ...state,
          players: state.players.map((p) =>
            p.id === action.playerId ? { ...p, hasRevealed: true } : p,
          ),
        };
      }

      case "ADVANCE_TO_CLUE_ROUND": {
        return transitionTo(state, "clue-round");
      }

      case "SUBMIT_CLUE": {
        const nextState = submitClue(state, action.playerId, action.clue);
        // Auto-advance when all clues are in
        if (allCluesSubmitted(nextState)) {
          return transitionTo(nextState, "discussion");
        }
        return nextState;
      }

      case "ADVANCE_TO_DISCUSSION":
        return transitionTo(state, "discussion");

      case "ADVANCE_TO_VOTING":
        return transitionTo(state, "voting");

      case "SUBMIT_VOTE": {
        const nextState = submitVote(state, action.voterId, action.targetId);
        // Auto-resolve when all votes are in
        if (allVotesSubmitted(nextState)) {
          const outcome = resolveVote(nextState);
          const afterOutcome = applyVoteOutcome(nextState, outcome);

          if (outcome.kind === "tie") {
            // Stay in voting phase for revote (state already reset by applyVoteOutcome)
            return afterOutcome;
          }

          if (outcome.kind === "double-tie") {
            // Build result immediately (no imposter guess)
            const result = buildRoundResult(afterOutcome, null);
            const withScores = applyScoreDeltas(afterOutcome, result.scoreDeltas);
            const withResult = transitionTo(withScores, "results");
            return { ...withResult, result };
          }

          // Eliminated — go to reveal
          return transitionTo(afterOutcome, "reveal");
        }
        return nextState;
      }

      case "RESOLVE_VOTES": {
        // Manual resolve (host action)
        const outcome = resolveVote(state);
        const afterOutcome = applyVoteOutcome(state, outcome);

        if (outcome.kind === "tie") return afterOutcome;

        if (outcome.kind === "double-tie") {
          const result = buildRoundResult(afterOutcome, null);
          const withScores = applyScoreDeltas(afterOutcome, result.scoreDeltas);
          const withResult = transitionTo(withScores, "results");
          return { ...withResult, result };
        }

        return transitionTo(afterOutcome, "reveal");
      }

      case "ADVANCE_TO_IMPOSTER_GUESS":
        return transitionTo(state, "imposter-guess");

      case "ADVANCE_TO_RESULTS": {
        const result = buildRoundResult(state, action.imposterGuess);
        const withScores = applyScoreDeltas(state, result.scoreDeltas);
        const withResult = transitionTo(withScores, "results");
        return { ...withResult, result, systemMessage: null };
      }

      case "CLEAR_MESSAGE":
        return { ...state, systemMessage: null };

      case "PLAY_AGAIN": {
        // Start a new round keeping scores, returning to role-reveal
        const nextState = transitionTo(state, "role-reveal");
        const pool = buildOfflinePool(state.settings);
        const wordEntry = selectWord(pool);
        const assignedPlayers = assignRoles(
          state.players,
          wordEntry,
          state.settings.imposterCount,
        );
        const turnOrder = generateTurnOrder(assignedPlayers);
        return {
          ...nextState,
          players: assignedPlayers,
          wordEntry,
          turnOrder,
          roundNumber: state.roundNumber + 1,
        };
      }

      case "RESET":
        return makeInitialState(state.settings);

      default:
        return state;
    }
  } catch (err) {
    if (err instanceof GameError) {
      // Surface error as system message rather than crashing
      return { ...state, systemMessage: err.message };
    }
    throw err;
  }
}

// ─── Context ────────────────────────────────────────────────────────────────

interface OfflineGameContext {
  state: GameState;
  /** Set the player list (name → id generated from index) */
  setPlayers: (names: string[]) => void;
  updateSettings: (s: Partial<GameSettings>) => void;
  startRound: () => void;
  revealRole: (playerId: string) => void;
  advanceToClueRound: () => void;
  submitClue: (playerId: string, clue: string) => void;
  advanceToDiscussion: () => void;
  advanceToVoting: () => void;
  submitVote: (voterId: string, targetId: string) => void;
  advanceToResults: (imposterGuess: string | null) => void;
  advanceToImposterGuess: () => void;
  playAgain: () => void;
  reset: () => void;
  clearMessage: () => void;
}

const OfflineGameCtx = createContext<OfflineGameContext | null>(null);

export function OfflineGameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, DEFAULT_SETTINGS, makeInitialState);

  const setPlayers = useCallback((names: string[]) => {
    const players = names.map((name, i) => ({ id: `player-${i}`, name }));
    dispatch({ type: "SET_PLAYERS", players });
  }, []);

  const updateSettings = useCallback((settings: Partial<GameSettings>) => {
    dispatch({ type: "UPDATE_SETTINGS", settings });
  }, []);

  const startRound = useCallback(() => dispatch({ type: "START_ROUND" }), []);
  const revealRole = useCallback(
    (playerId: string) => dispatch({ type: "REVEAL_ROLE", playerId }),
    [],
  );
  const advanceToClueRound = useCallback(
    () => dispatch({ type: "ADVANCE_TO_CLUE_ROUND" }),
    [],
  );
  const submitClueAction = useCallback(
    (playerId: string, clue: string) =>
      dispatch({ type: "SUBMIT_CLUE", playerId, clue }),
    [],
  );
  const advanceToDiscussion = useCallback(
    () => dispatch({ type: "ADVANCE_TO_DISCUSSION" }),
    [],
  );
  const advanceToVoting = useCallback(
    () => dispatch({ type: "ADVANCE_TO_VOTING" }),
    [],
  );
  const submitVoteAction = useCallback(
    (voterId: string, targetId: string) =>
      dispatch({ type: "SUBMIT_VOTE", voterId, targetId }),
    [],
  );
  const advanceToResults = useCallback(
    (imposterGuess: string | null) =>
      dispatch({ type: "ADVANCE_TO_RESULTS", imposterGuess }),
    [],
  );
  const advanceToImposterGuess = useCallback(
    () => dispatch({ type: "ADVANCE_TO_IMPOSTER_GUESS" }),
    [],
  );
  const playAgain = useCallback(() => dispatch({ type: "PLAY_AGAIN" }), []);
  const reset = useCallback(() => dispatch({ type: "RESET" }), []);
  const clearMessage = useCallback(
    () => dispatch({ type: "CLEAR_MESSAGE" }),
    [],
  );

  const ctx: OfflineGameContext = {
    state,
    setPlayers,
    updateSettings,
    startRound,
    revealRole,
    advanceToClueRound,
    submitClue: submitClueAction,
    advanceToDiscussion,
    advanceToVoting,
    submitVote: submitVoteAction,
    advanceToResults,
    advanceToImposterGuess,
    playAgain,
    reset,
    clearMessage,
  };

  return <OfflineGameCtx.Provider value={ctx}>{children}</OfflineGameCtx.Provider>;
}

export function useOfflineGame(): OfflineGameContext {
  const ctx = useContext(OfflineGameCtx);
  if (!ctx) {
    throw new Error("useOfflineGame must be used within <OfflineGameProvider>");
  }
  return ctx;
}

/** Helper: get a player's private data (safe — returns undefined if not their turn) */
export function getPrivatePlayerData(state: GameState, playerId: string) {
  return state.players.find((p) => p.id === playerId);
}

/** Returns the word entry for display only during results phase */
export function getResultsWordEntry(state: GameState): WordEntry | null {
  if (state.phase !== "results") return null;
  return state.wordEntry;
}

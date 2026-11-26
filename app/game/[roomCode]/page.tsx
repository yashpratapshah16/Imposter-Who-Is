"use client";

import { use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { getOrCreateGuestToken } from "@/lib/client/session";
import { getReadableErrorMessage } from "@/lib/client/errors";
import { useLeaveOnTabClose } from "@/lib/client/useLeaveOnTabClose";
import { validateClue } from "@/lib/game-core/clues";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { GameCard } from "@/components/game/GameCard";
import { FlipRoleCard } from "@/components/game/FlipRoleCard";
import {
  ShieldAlert,
  Award,
  ArrowRight,
  Trophy,
  Loader2,
  RefreshCw,
  Send,
  MessageSquare,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";

interface GamePageProps {
  params: Promise<{ roomCode: string }>;
}

export default function GamePage({ params }: GamePageProps) {
  const resolvedParams = use(params);
  const roomCode = resolvedParams.roomCode.toUpperCase();
  const router = useRouter();

  // If user navigated to mock /game/offline, redirect to the real offline flow
  useEffect(() => {
    if (roomCode.toLowerCase() === "offline") {
      router.replace("/play/offline");
    }
  }, [roomCode, router]);

  const [sessionToken] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return getOrCreateGuestToken();
    }
    return "";
  });

  const room = useQuery(
    api.rooms.getRoom,
    sessionToken && roomCode.toLowerCase() !== "offline"
      ? { roomCode, sessionToken }
      : "skip",
  );

  const round = room?.currentRound;
  const roundId = round?._id;

  const myRole = useQuery(
    api.rounds.getMyRole,
    roundId && sessionToken && room?.caller ? { roundId, sessionToken } : "skip",
  );

  const clues = useQuery(
    api.clues.getClues,
    roundId ? { roundId } : "skip",
  );

  const votes = useQuery(
    api.voting.getVotes,
    roundId ? { roundId } : "skip",
  );

  const messages = useQuery(
    api.chat.getMessages,
    room?.roomId ? { roomId: room.roomId } : "skip",
  );

  // Mutations
  const markRoleRevealed = useMutation(api.rounds.markRoleRevealed);
  const advanceToClueRound = useMutation(api.rounds.advanceToClueRound);
  const submitClue = useMutation(api.clues.submitClue);
  const advanceToVoting = useMutation(api.rounds.advanceToVoting);
  const reopenDiscussion = useMutation(api.rounds.reopenDiscussion);
  const startExtraClueSubRound = useMutation(api.rounds.startExtraClueSubRound);
  const submitVote = useMutation(api.voting.submitVote);
  const advanceToImposterGuess = useMutation(api.rounds.advanceToImposterGuess);
  const advanceToResults = useMutation(api.rounds.advanceToResults);
  const submitImposterGuess = useMutation(api.rounds.submitImposterGuess);
  const startNextRound = useMutation(api.rounds.startRound);
  const sendChatMessage = useMutation(api.chat.sendMessage);
  const leaveRoomMutation = useMutation(api.rooms.leaveRoom);

  // Local state
  const [isHoldingRole, setIsHoldingRole] = useState(false);
  const [peekedRoundId, setPeekedRoundId] = useState<string | null>(null);
  const hasPeekedRole = Boolean(roundId && peekedRoundId === roundId);
  const [clueText, setClueText] = useState("");
  const [clueError, setClueError] = useState<string | null>(null);
  const [selectedSuspect, setSelectedSuspect] = useState<Id<"players"> | null>(null);
  const [imposterGuessText, setImposterGuessText] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  // Warn before tab close/reload and leave room via beacon if tab closes
  useLeaveOnTabClose({
    roomId: room?.roomId,
    sessionToken,
    enabled: Boolean(room && room.caller !== null && !isLeaving),
  });

  // Auto-redirect to join page if room does not exist (expired or deleted)
  useEffect(() => {
    if (room === null && roomCode.toLowerCase() !== "offline") {
      toast.info(`Room ${roomCode} has expired or was deleted.`);
      router.replace("/join");
    }
  }, [room, roomCode, router]);

  // Auto-redirect back to lobby if round was stopped mid-game (e.g. <3 players remaining)
  useEffect(() => {
    if (room && room.status === "lobby") {
      toast.info("Round stopped — returning to lobby.");
      router.replace(`/room/${roomCode}`);
    }
  }, [room, roomCode, router]);

  // Notify all players when a vote tie occurs
  const prevRevoteRef = useRef<number>(0);
  useEffect(() => {
    const currentRevote = round?.revoteRound ?? 0;
    if (prevRevoteRef.current === 0 && currentRevote > 0) {
      toast.warning("Votes tied! Discuss, give one more clue, or revote.", {
        duration: 5000,
      });
    }
    prevRevoteRef.current = currentRevote;
  }, [round?.revoteRound]);

  if (roomCode.toLowerCase() === "offline") {
    return (
      <div className="flex items-center justify-center min-h-dvh">
        <Loader2 className="h-8 w-8 animate-spin text-game-accent" />
      </div>
    );
  }

  if (room === undefined) {
    return (
      <div className="flex flex-col items-center justify-center min-h-dvh gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-game-accent" />
        <p className="text-sm text-muted-foreground">Connecting to game…</p>
      </div>
    );
  }

  if (room === null) {
    return (
      <div className="flex flex-col items-center justify-center min-h-dvh gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-game-accent" />
        <p className="text-sm text-muted-foreground">Room expired or not found. Redirecting…</p>
      </div>
    );
  }

  if (!round) {
    return (
      <div className="flex flex-col items-center justify-center min-h-dvh px-4 gap-4 text-center">
        <h1 className="text-2xl font-bold">No Active Round</h1>
        <p className="text-sm text-muted-foreground">
          Waiting for the host to begin the round.
        </p>
        <Button onClick={() => router.push(`/room/${roomCode}`)}>
          Go to Lobby
        </Button>
      </div>
    );
  }

  if (room.caller === null) {
    return (
      <div className="flex flex-col items-center justify-center min-h-dvh px-4 gap-4 text-center max-w-sm mx-auto">
        <h1 className="text-2xl font-bold">Not in This Game</h1>
        <p className="text-sm text-muted-foreground">
          Your guest session is not part of room <span className="font-mono font-bold text-foreground">{roomCode}</span>.
        </p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push("/")}>
            Home
          </Button>
          <Button onClick={() => router.push(`/room/${roomCode}`)}>
            Go to Room
          </Button>
        </div>
      </div>
    );
  }

  const phase = round.phase;
  const isHost = Boolean(room.caller?.isHost);
  const currentSpeakerId = round.turnOrder[round.currentTurnIndex];
  const isMyClueTurn = currentSpeakerId === room.caller?.playerId;
  const currentSpeaker = room.players.find((p) => p._id === currentSpeakerId);

  // Actions
  async function handleRevealHide() {
    if (!roundId) return;
    try {
      setIsHoldingRole(false);
      await markRoleRevealed({ roundId, sessionToken });
    } catch (err: unknown) {
      toast.error(getReadableErrorMessage(err, "Failed to update role status."));
    }
  }

  async function handleSubmitClue() {
    const trimmed = clueText.trim();
    if (!roundId) return;

    // Client-side validation so multi-word, invalid, or duplicate clues are caught cleanly
    try {
      const normalized = validateClue(trimmed);
      if (clues?.some((c) => c.clue === normalized)) {
        const msg = `"${normalized}" has already been used as a clue this round. Please choose a different clue.`;
        setClueError(msg);
        toast.error(msg);
        return;
      }
    } catch (err: unknown) {
      const msg = getReadableErrorMessage(err, "Clue must be a single word or number.");
      setClueError(msg);
      toast.error(msg);
      return;
    }

    try {
      setClueError(null);
      setIsSubmitting(true);
      await submitClue({ roundId, sessionToken, clue: trimmed });
      setClueText("");
      toast.success("Clue submitted!");
    } catch (err: unknown) {
      const msg = getReadableErrorMessage(err, "Failed to submit clue.");
      setClueError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCastVote() {
    if (!selectedSuspect || !roundId) return;
    try {
      setIsSubmitting(true);
      await submitVote({
        roundId,
        sessionToken,
        targetId: selectedSuspect,
      });
      setSelectedSuspect(null);
      toast.success("Vote registered!");
    } catch (err: unknown) {
      toast.error(getReadableErrorMessage(err, "Failed to submit vote."));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSendImposterGuess(forfeit: boolean = false) {
    if (!roundId) return;
    try {
      setIsSubmitting(true);
      await submitImposterGuess({
        roundId,
        sessionToken,
        guess: forfeit ? null : imposterGuessText.trim() || null,
      });
    } catch (err: unknown) {
      toast.error(getReadableErrorMessage(err, "Failed to submit guess."));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSendChat() {
    const trimmed = chatInput.trim();
    if (!trimmed || !room) return;
    try {
      await sendChatMessage({
        roomId: room.roomId,
        sessionToken,
        message: trimmed,
      });
      setChatInput("");
    } catch (err: unknown) {
      toast.error(getReadableErrorMessage(err, "Could not send message."));
    }
  }

  async function handlePlayNextRound() {
    if (!room || !isHost) return;
    try {
      setIsSubmitting(true);
      await startNextRound({
        roomId: room.roomId,
        sessionToken,
      });
    } catch (err: unknown) {
      toast.error(getReadableErrorMessage(err, "Could not start next round."));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleLeaveGame() {
    if (!room || isLeaving) return;
    try {
      setIsLeaving(true);
      await leaveRoomMutation({
        roomId: room.roomId,
        sessionToken,
      });
      setShowLeaveConfirm(false);
      toast.success("Left the game.");
      router.push("/");
    } catch (err: unknown) {
      toast.error(getReadableErrorMessage(err, "Could not leave game."));
      setIsLeaving(false);
    }
  }

  return (
    <div className="flex flex-col min-h-dvh bg-background px-4 py-6 gap-5 max-w-lg mx-auto w-full">
      {/* Top Phase Header */}
      <div className="flex justify-between items-center text-xs font-semibold tracking-widest uppercase text-muted-foreground">
        <span>Room: {roomCode}</span>
        <div className="flex items-center gap-3">
          <span>Round {round.roundNumber}</span>
          <button
            type="button"
            onClick={() => setShowLeaveConfirm(true)}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1 text-destructive hover:text-destructive/80 font-bold normal-case tracking-normal px-2 py-1 rounded-lg hover:bg-destructive/10 transition-colors"
            title="Leave Game"
          >
            <LogOut className="h-3.5 w-3.5" />
            Leave
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={showLeaveConfirm}
        title="Leave Game?"
        description="Are you sure you want to leave the game? Your round data will be removed and you will return to the home page."
        confirmLabel="Leave Game"
        isLoading={isSubmitting}
        onConfirm={handleLeaveGame}
        onCancel={() => setShowLeaveConfirm(false)}
      />

      {/* ─── PHASE 1: ROLE REVEAL ─────────────────────────────────────────── */}
      {phase === "role-reveal" && (
        <div className="flex flex-col min-h-[75vh] justify-between gap-6 my-auto">
          <div className="flex flex-col gap-1 text-center">
            <span className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
              Phase 1: Role Reveal
            </span>
            <h1 className="text-2xl font-black">Your Secret Role</h1>
            <p className="text-sm text-muted-foreground">
              Press and hold the card to peek. Release to hide!
            </p>
          </div>

          <div className="my-auto flex flex-col items-center">
            <FlipRoleCard
              key={roundId}
              isHolding={isHoldingRole}
              hasPeeked={hasPeekedRole || Boolean(myRole?.hasRevealed)}
              role={myRole?.role === "imposter" ? "imposter" : "normal"}
              secretWord={myRole?.secretWord ?? undefined}
              imposterHint={myRole?.imposterHint ?? undefined}
              onHoldStart={() => {
                setIsHoldingRole(true);
                if (roundId) setPeekedRoundId(roundId);
              }}
              onHoldEnd={() => setIsHoldingRole(false)}
            />
          </div>

          <div className="flex flex-col gap-3">
            {myRole?.hasRevealed ? (
              <p className="text-xs text-center text-game-safe font-semibold">
                ✓ Ready! Waiting for other players (hold card above to peek again)…
              </p>
            ) : hasPeekedRole && !isHoldingRole ? (
              <Button
                size="lg"
                onClick={handleRevealHide}
                className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
              >
                Proceed <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            ) : null}

            {isHost && (
              <Button
                variant="outline"
                onClick={() => {
                  if (roundId) advanceToClueRound({ roundId, sessionToken });
                }}
                className="w-full"
              >
                Advance to Clues (Host Override)
              </Button>
            )}
          </div>
        </div>
      )}

      {/* ─── PHASE 2: CLUE ROUND ─────────────────────────────────────────── */}
      {phase === "clue-round" && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <div className="flex justify-between items-center text-xs font-semibold tracking-widest uppercase text-muted-foreground">
              <span>
                {round.clueSubRound > 0 ? "Extra Clue Sub-Round (Tie-Breaker)" : "Clue Round"}
              </span>
              <span>Turn {round.currentTurnIndex + 1} / {round.turnOrder.length}</span>
            </div>
            <h1 className="text-2xl font-extrabold">
              {round.clueSubRound > 0 ? "One More Clue!" : "Clue Submission"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {isMyClueTurn ? (
                <strong className="text-game-accent">It is your turn to give a clue!</strong>
              ) : (
                <>Waiting for <strong className="text-foreground">{currentSpeaker?.nickname}</strong> to give a clue…</>
              )}
            </p>
          </div>

          {/* Clue Input if my turn */}
          {isMyClueTurn && (
            <GameCard className="flex flex-col gap-3 border-game-accent shadow-md">
              <label className="text-xs font-bold uppercase text-game-accent">
                Your Single Clue (Word or Number)
              </label>
              <Input
                value={clueText}
                onChange={(e) => {
                  setClueError(null);
                  setClueText(e.target.value);
                }}
                onKeyDown={(e) => e.key === "Enter" && handleSubmitClue()}
                placeholder="e.g. ROUND or 18"
                className="h-12 text-base font-semibold"
                autoFocus
              />
              {clueError && (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {clueError}
                </p>
              )}
              <Button
                onClick={handleSubmitClue}
                disabled={!clueText.trim() || isSubmitting}
                className="h-12 bg-game-accent text-game-accent-fg font-bold rounded-xl"
              >
                Submit Clue
              </Button>
            </GameCard>
          )}

          {/* Submitted Clues List */}
          <section className="flex flex-col gap-2">
            <h2 className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
              Clues Given ({clues?.length ?? 0})
            </h2>
            <div className="flex flex-col gap-2">
              {clues?.map((c) => (
                <div
                  key={c._id}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-card border border-border"
                >
                  <span className="font-semibold text-sm">{c.playerName}</span>
                  <span className="text-sm font-extrabold uppercase px-2.5 py-1 rounded-md bg-muted text-game-accent">
                    {c.clue}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ─── PHASE 3: DISCUSSION ─────────────────────────────────────────── */}
      {phase === "discussion" && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
              {round.revoteRound > 0 ? "Tie-Breaker Discussion" : "Discussion"}
            </span>
            <h1 className="text-2xl font-extrabold">Discuss the Clues!</h1>
            <p className="text-sm text-muted-foreground">
              Debate who gave the most suspicious clue.
            </p>
          </div>

          {/* Clues Summary */}
          <div className="grid grid-cols-1 gap-2">
            {clues?.map((c, i) => (
              <div
                key={c._id}
                className="flex items-center justify-between p-3.5 rounded-xl bg-card border border-border"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-mono">#{i + 1}</span>
                  <span className="font-semibold text-sm">{c.playerName}</span>
                </div>
                <span className="text-sm font-black uppercase tracking-wider text-game-accent px-2.5 py-1 rounded-lg bg-game-accent/10 border border-game-accent/30">
                  {c.clue}
                </span>
              </div>
            ))}
          </div>

          {/* Realtime Chat Widget */}
          <GameCard className="flex flex-col gap-3 p-3">
            <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase">
              <MessageSquare className="h-4 w-4" /> Live Room Chat
            </div>
            <div className="h-32 overflow-y-auto flex flex-col gap-1.5 p-2 bg-muted/40 rounded-xl text-xs">
              {messages && messages.length > 0 ? (
                messages.map((m) => (
                  <div
                    key={m._id}
                    className={`flex gap-1.5 ${m.isSystem ? "text-game-warning font-semibold" : ""}`}
                  >
                    <span className={m.isSystem ? "text-game-warning font-bold" : "font-bold text-foreground"}>
                      {m.senderName}:
                    </span>
                    <span className={m.isSystem ? "text-game-warning" : "text-muted-foreground"}>
                      {m.message}
                    </span>
                  </div>
                ))
              ) : (
                <span className="text-muted-foreground text-center my-auto">
                  Type below to chat with players…
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendChat()}
                placeholder="Say something…"
                className="h-10 text-xs"
                maxLength={150}
              />
              <Button size="icon" onClick={handleSendChat} disabled={!chatInput.trim()} className="h-10 w-10 shrink-0">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </GameCard>

          {isHost && (
            <div className="mt-auto pt-4 flex flex-col gap-2">
              {round.revoteRound > 0 && round.clueSubRound === 0 && (
                <Button
                  variant="outline"
                  onClick={() => roundId && startExtraClueSubRound({ roundId, sessionToken })}
                  size="lg"
                  className="w-full h-12 text-sm font-bold rounded-2xl border-game-warning/40 text-game-warning hover:bg-game-warning/10"
                >
                  Give 1 More Clue (Same Word)
                </Button>
              )}
              <Button
                onClick={() => roundId && advanceToVoting({ roundId, sessionToken })}
                size="lg"
                className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
              >
                {round.revoteRound > 0 ? "Proceed to Revote" : "Proceed to Voting"}{" "}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* ─── PHASE 4: VOTING ─────────────────────────────────────────────── */}
      {phase === "voting" && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
              Voting Phase {round.revoteRound > 0 ? `(Revote #${round.revoteRound})` : ""}
            </span>
            <h1 className="text-2xl font-extrabold">Who is the Imposter?</h1>
            <p className="text-sm text-muted-foreground">
              Select the player you want to eliminate (
              {votes?.reduce((sum, v) => sum + v.count, 0) ?? 0}/{room.players.length} voted).
            </p>
          </div>

          {/* Tie Alert & Host Tie-Breaker Options */}
          {round.revoteRound > 0 && (
            <GameCard className="flex flex-col gap-3 border-game-warning bg-game-warning/10 p-4">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="h-5 w-5 text-game-warning shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-extrabold text-game-warning">
                    Votes Tied!
                  </span>
                  <p className="text-xs text-muted-foreground">
                    {round.tiedPlayerIds.length > 0
                      ? `Tie between ${round.tiedPlayerIds
                          .map((id) => room.players.find((p) => p._id === id)?.nickname ?? "Unknown")
                          .join(" & ")}. `
                      : ""}
                    Cast your revote below
                    {isHost ? ", or choose a tie-breaker option:" : "."}
                  </p>
                </div>
              </div>
              {isHost && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => roundId && reopenDiscussion({ roundId, sessionToken })}
                    className="flex-1 h-9 text-xs font-bold border-game-warning/40 hover:bg-game-warning/15"
                  >
                    Discuss Again
                  </Button>
                  {round.clueSubRound === 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => roundId && startExtraClueSubRound({ roundId, sessionToken })}
                      className="flex-1 h-9 text-xs font-bold border-game-warning/40 hover:bg-game-warning/15"
                    >
                      Extra Clue Round
                    </Button>
                  )}
                </div>
              )}
            </GameCard>
          )}

          {round.callerHasVoted ? (
            <GameCard className="p-6 text-center flex flex-col items-center gap-2">
              <Loader2 className="h-7 w-7 animate-spin text-game-accent" />
              <p className="font-bold text-sm">Vote Submitted!</p>
              <p className="text-xs text-muted-foreground">
                Waiting for remaining players to cast their votes…
              </p>
            </GameCard>
          ) : (
            <>
              <div className="flex flex-col gap-2">
                {room.players
                  .filter((p) => p._id !== room.caller?.playerId)
                  .map((p) => {
                    const isSelected = selectedSuspect === p._id;
                    const playerClues = clues
                      ?.filter((c) => c.playerId === p._id)
                      .map((c) => c.clue);

                    return (
                      <button
                        key={p._id}
                        onClick={() => setSelectedSuspect(p._id)}
                        className={`flex items-center justify-between p-4 rounded-xl border text-left transition-all ${
                          isSelected
                            ? "border-game-imposter bg-game-imposter/15 text-foreground ring-1 ring-game-imposter/30"
                            : "border-border bg-card hover:bg-card/80 text-foreground"
                        }`}
                      >
                        <div className="flex flex-col">
                          <span className="font-bold text-base">{p.nickname}</span>
                          {playerClues && playerClues.length > 0 && (
                            <span className="text-xs text-muted-foreground">
                              Clue{playerClues.length > 1 ? "s" : ""}:{" "}
                              {playerClues.map((c) => `"${c}"`).join(", ")}
                            </span>
                          )}
                        </div>
                        <div
                          className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                            isSelected
                              ? "border-game-imposter bg-game-imposter text-white"
                              : "border-muted-foreground/40"
                          }`}
                        >
                          {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                      </button>
                    );
                  })}
              </div>

              <div className="mt-auto pt-4">
                <Button
                  onClick={handleCastVote}
                  disabled={!selectedSuspect || isSubmitting}
                  size="lg"
                  className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
                >
                  Confirm Vote
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {/* ─── PHASE 5: REVEAL ─────────────────────────────────────────────── */}
      {phase === "reveal" && (
        <div className="flex flex-col items-center justify-center min-h-[70vh] gap-6 text-center my-auto">
          <div className="w-20 h-20 rounded-3xl bg-game-imposter/20 text-game-imposter flex items-center justify-center">
            <ShieldAlert className="h-10 w-10" />
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
              Vote Outcome
            </span>
            <h1 className="text-3xl font-black">
              {room.players.find((p) => p._id === round.eliminatedPlayerId)?.nickname} was Eliminated!
            </h1>
          </div>

          {round.eliminatedIsImposter ? (
            <>
              <GameCard className="w-full p-4 flex flex-col items-center gap-1 border-game-imposter">
                <span className="text-xs text-muted-foreground uppercase">Their Identity</span>
                <span className="text-2xl font-black text-game-imposter">🚨 THE IMPOSTER</span>
              </GameCard>
              <div className="w-full flex flex-col gap-3 mt-4">
                {room.caller?.playerId === round.eliminatedPlayerId ? (
                  <Button
                    size="lg"
                    onClick={() => roundId && advanceToImposterGuess({ roundId, sessionToken })}
                    className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg rounded-2xl"
                  >
                    Make Your Final Guess <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                ) : (
                  <p className="text-sm text-muted-foreground animate-pulse">
                    Waiting for the imposter to make their final guess…
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <GameCard className="w-full p-4 flex flex-col items-center gap-1 border-game-safe">
                <span className="text-xs text-muted-foreground uppercase">Their Identity</span>
                <span className="text-2xl font-black text-game-safe">🛡️ NORMAL PLAYER</span>
              </GameCard>
              <p className="text-xs text-muted-foreground">
                A normal player was eliminated — the imposter escaped!
              </p>
              <div className="w-full flex flex-col gap-3 mt-4">
                {isHost ? (
                  <Button
                    size="lg"
                    onClick={() => roundId && advanceToResults({ roundId, sessionToken })}
                    className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg rounded-2xl"
                  >
                    See Results <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                ) : (
                  <p className="text-sm text-muted-foreground animate-pulse">
                    Waiting for host to view results…
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* ─── PHASE 6: IMPOSTER GUESS ─────────────────────────────────────── */}
      {phase === "imposter-guess" && (
        <div className="flex flex-col min-h-[75vh] justify-between gap-6 my-auto">
          <div className="flex flex-col gap-1 text-center">
            <span className="text-xs font-semibold tracking-widest uppercase text-game-imposter">
              Final Chance
            </span>
            <h1 className="text-2xl font-black">Imposter&rsquo;s Last Guess</h1>
            <p className="text-sm text-muted-foreground">
              If the imposter correctly guesses the secret word, they steal the victory!
            </p>
          </div>

          {room.caller?.playerId === round.eliminatedPlayerId ? (
            <GameCard className="flex flex-col gap-4">
              <label className="text-xs font-bold text-muted-foreground">
                Guess the Secret Word
              </label>
              <Input
                value={imposterGuessText}
                onChange={(e) => setImposterGuessText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendImposterGuess(false)}
                placeholder="Type your guess…"
                className="h-12 text-base uppercase"
                autoFocus
              />
              <Button
                onClick={() => handleSendImposterGuess(false)}
                disabled={!imposterGuessText.trim() || isSubmitting}
                className="h-12 bg-game-accent text-game-accent-fg font-bold rounded-xl"
              >
                Submit Guess
              </Button>
              <button
                onClick={() => handleSendImposterGuess(true)}
                className="text-xs text-muted-foreground hover:text-foreground underline text-center"
              >
                I don&rsquo;t know the word (Forfeit)
              </button>
            </GameCard>
          ) : (
            <div className="text-center py-12">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-game-accent mb-3" />
              <p className="text-sm text-muted-foreground">
                Waiting for the imposter to submit their guess…
              </p>
            </div>
          )}
        </div>
      )}

      {/* ─── PHASE 7: RESULTS ───────────────────────────────────────────── */}
      {phase === "results" && round.result && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col items-center text-center gap-2 pt-2">
            <Trophy className="h-12 w-12 text-game-accent" />
            <h1 className="text-3xl font-black text-game-accent">
              {round.result.outcome === "players-win"
                ? "Players Win!"
                : round.result.outcome === "imposters-win-guess"
                ? "Imposter Steals Victory!"
                : round.result.outcome === "imposters-win-double-tie"
                ? "Persistent Tie — Imposter Wins!"
                : "Imposter Escaped!"}
            </h1>
          </div>

          {/* Secret Word Reveal */}
          <GameCard className="flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <span className="text-xs font-semibold text-muted-foreground uppercase">Secret Word</span>
              <span className="text-lg font-black text-game-accent">{round.result.secretWord}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border pb-3">
              <span className="text-xs font-semibold text-muted-foreground uppercase">Imposter&rsquo;s Hint</span>
              <span className="text-base font-bold text-game-warning">{round.result.hintWord}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase">Imposter</span>
              <span className="text-base font-bold text-game-imposter">
                {room.players.find((p) => p._id === round.result?.imposterId)?.nickname}
              </span>
            </div>
          </GameCard>

          {/* Scoreboard */}
          <section className="flex flex-col gap-2">
            <h2 className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
              Scoreboard
            </h2>
            <div className="flex flex-col gap-2">
              {room.players
                .slice()
                .sort((a, b) => b.score - a.score)
                .map((p) => {
                  const delta = round.result?.scoreDeltas[p._id] ?? 0;
                  const isPlayerImposter =
                    round.imposterIds?.includes(p._id) ??
                    p._id === round.result?.imposterId;

                  return (
                    <div
                      key={p._id}
                      className="flex items-center justify-between p-3.5 rounded-xl bg-card border border-border"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{p.nickname}</span>
                        {isPlayerImposter && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-game-imposter/15 text-game-imposter">
                            IMPOSTER
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-game-safe">
                          +{delta}
                        </span>
                        <span className="text-base font-black font-mono w-16 text-right">
                          {p.score} pts
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </section>

          {/* Actions */}
          <div className="flex flex-col gap-3 pt-4">
            {isHost ? (
              <Button
                onClick={handlePlayNextRound}
                disabled={isSubmitting}
                size="lg"
                className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
              >
                <RefreshCw className="mr-2 h-5 w-5" /> Start Next Round
              </Button>
            ) : (
              <p className="text-center text-sm text-muted-foreground animate-pulse">
                Waiting for host to start next round…
              </p>
            )}
            <Link
              href="/"
              className="w-full text-center text-sm font-semibold text-muted-foreground hover:text-foreground py-2"
            >
              Exit to Home
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

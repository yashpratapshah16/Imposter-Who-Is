"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { getOrCreateGuestToken } from "@/lib/client/session";
import { getReadableErrorMessage } from "@/lib/client/errors";
import { useLeaveOnTabClose } from "@/lib/client/useLeaveOnTabClose";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { NavBack } from "@/components/layout/NavBack";
import { PlayerList, type Player } from "@/components/game/PlayerList";
import { RoomChat } from "@/components/game/RoomChat";
import { GameCard } from "@/components/game/GameCard";
import { WORD_PACKS } from "@/components/offline/LobbyView";
import { Copy, Check, Share2, Users, Loader2, ArrowRight, LogOut } from "lucide-react";
import { toast } from "sonner";

interface LobbyPageProps {
  params: Promise<{ roomCode: string }>;
}

export default function LobbyPage({ params }: LobbyPageProps) {
  const resolvedParams = use(params);
  const roomCode = resolvedParams.roomCode.toUpperCase();
  const router = useRouter();

  const [sessionToken] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return getOrCreateGuestToken();
    }
    return "";
  });
  const [copied, setCopied] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [kickTarget, setKickTarget] = useState<{ id: string; name: string } | null>(null);
  const [isKicking, setIsKicking] = useState(false);
  const [joinNickname, setJoinNickname] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const room = useQuery(
    api.rooms.getRoom,
    sessionToken ? { roomCode, sessionToken } : "skip",
  );
  const customPacks = useQuery(
    api.wordPacks.listMyCustomPacks,
    sessionToken ? { sessionToken } : "skip",
  );
  const uploadedPacks = useQuery(api.wordPacks.listUploadedPacks, {});

  const joinRoomMutation = useMutation(api.rooms.joinRoom);
  const toggleReadyMutation = useMutation(api.rooms.toggleReady);
  const startRoundMutation = useMutation(api.rounds.startRound);
  const updateSettingsMutation = useMutation(api.rooms.updateSettings);
  const leaveRoomMutation = useMutation(api.rooms.leaveRoom);
  const kickPlayerMutation = useMutation(api.rooms.kickPlayer);

  // Redirect to join page if room does not exist (expired or deleted)
  useEffect(() => {
    if (room === null) {
      toast.info(`Room ${roomCode} has expired or was deleted.`);
      router.replace("/join");
    }
  }, [room, roomCode, router]);

  // Warn before tab close/reload and leave room via beacon if tab closes
  useLeaveOnTabClose({
    roomId: room?.roomId,
    sessionToken,
    enabled: Boolean(room && room.caller !== null && !isLeaving),
  });

  // Auto-navigate joined players when host starts game
  useEffect(() => {
    if (room?.status === "in-game" && room.caller !== null) {
      router.push(`/game/${roomCode}`);
    }
  }, [room?.status, room?.caller, roomCode, router]);

  function copyCode() {
    navigator.clipboard.writeText(roomCode).catch(() => {});
    setCopied(true);
    toast.success("Room code copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  }

  function handleShare() {
    if (typeof window !== "undefined" && navigator.share) {
      navigator.share({
        title: "Join my Imposter room!",
        text: `Play Imposter with me! Room code: ${roomCode}`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      copyCode();
    }
  }

  async function handleToggleReady() {
    if (!room) return;
    try {
      await toggleReadyMutation({
        roomId: room.roomId,
        sessionToken,
      });
    } catch (err: unknown) {
      const msg = getReadableErrorMessage(err, "Failed to update status.");
      toast.error(msg);
    }
  }

  async function handleStartGame() {
    if (!room || isStarting) return;
    try {
      setIsStarting(true);
      await startRoundMutation({
        roomId: room.roomId,
        sessionToken,
      });
      // Redirect will be triggered by room.status === "in-game"
    } catch (err: unknown) {
      const msg = getReadableErrorMessage(err, "Failed to start game.");
      toast.error(msg);
      setIsStarting(false);
    }
  }

  async function handleTogglePack(packId: string) {
    if (!room || !isHost) return;
    const current = room.settings.wordPackIds;
    if (current.includes(packId) && current.length <= 1) {
      toast.error("At least 1 word pack must be selected.");
      return;
    }
    const nextPacks = current.includes(packId)
      ? current.filter((id) => id !== packId)
      : [...current, packId];

    try {
      await updateSettingsMutation({
        roomId: room.roomId,
        sessionToken,
        settings: {
          ...room.settings,
          wordPackId: nextPacks[0],
          wordPackIds: nextPacks,
        },
      });
    } catch (err: unknown) {
      const msg = getReadableErrorMessage(err, "Failed to update packs.");
      toast.error(msg);
    }
  }

  async function handleSetImposterCount(count: number) {
    if (!room || !isHost) return;
    try {
      await updateSettingsMutation({
        roomId: room.roomId,
        sessionToken,
        settings: {
          ...room.settings,
          imposterCount: count,
        },
      });
    } catch (err: unknown) {
      const msg = getReadableErrorMessage(err, "Failed to update imposter count.");
      toast.error(msg);
    }
  }

  async function handleLeaveRoom() {
    if (!room || isLeaving) return;
    try {
      setIsLeaving(true);
      await leaveRoomMutation({
        roomId: room.roomId,
        sessionToken,
      });
      setShowLeaveConfirm(false);
      toast.success("Left room.");
      router.push("/");
    } catch (err: unknown) {
      const msg = getReadableErrorMessage(err, "Failed to leave room.");
      toast.error(msg);
      setIsLeaving(false);
    }
  }

  async function handleKickPlayer() {
    if (!room || !kickTarget || isKicking) return;
    try {
      setIsKicking(true);
      await kickPlayerMutation({
        roomId: room.roomId,
        sessionToken,
        targetPlayerId: kickTarget.id as Id<"players">,
      });
      toast.success(`Removed ${kickTarget.name} from the room.`);
      setKickTarget(null);
    } catch (err: unknown) {
      toast.error(getReadableErrorMessage(err, "Failed to remove player."));
    } finally {
      setIsKicking(false);
    }
  }

  async function handleJoinViaShareLink(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!room || isJoining) return;

    const trimmed = joinNickname.trim();
    if (trimmed.length === 0 || trimmed.length > 20) {
      const msg = "Nickname must be between 1 and 20 characters.";
      setJoinError(msg);
      toast.error(msg);
      return;
    }

    try {
      setJoinError(null);
      setIsJoining(true);
      await joinRoomMutation({
        sessionToken: sessionToken || getOrCreateGuestToken(),
        roomCode,
        nickname: trimmed,
      });
      toast.success(`Joined room ${roomCode}!`);
    } catch (err: unknown) {
      const msg = getReadableErrorMessage(err, "Failed to join room.");
      setJoinError(msg);
      toast.error(msg);
    } finally {
      setIsJoining(false);
    }
  }

  if (room === undefined) {
    return (
      <div className="flex flex-col items-center justify-center min-h-dvh gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-game-accent" />
        <p className="text-sm text-muted-foreground">Connecting to room…</p>
      </div>
    );
  }

  if (room === null) {
    return (
      <div className="flex flex-col items-center justify-center min-h-dvh px-4 gap-4 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-game-accent" />
        <p className="text-sm text-muted-foreground">
          Room &ldquo;{roomCode}&rdquo; does not exist or has expired. Redirecting…
        </p>
        <Button onClick={() => router.replace("/join")} className="mt-2">
          Go to Join Room
        </Button>
      </div>
    );
  }

  // Unjoined / temp visitor opening a share link directly
  if (room.caller === null) {
    if (room.status === "in-game") {
      return (
        <div className="flex flex-col items-center justify-center min-h-dvh px-4 gap-4 text-center max-w-sm mx-auto">
          <h1 className="text-2xl font-bold">Game in Progress</h1>
          <p className="text-sm text-muted-foreground">
            Room <span className="font-mono font-bold text-foreground">{roomCode}</span> is currently mid-round. Please wait for the round to finish or return home.
          </p>
          <Button onClick={() => router.push("/")} className="mt-2">
            Back to Home
          </Button>
        </div>
      );
    }

    return (
      <div className="flex flex-col min-h-dvh bg-background px-6 py-8 gap-6 max-w-sm mx-auto w-full">
        <NavBack href="/" label="Home" />

        <div className="flex flex-col gap-1 mt-2">
          <span className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
            Invited to Room
          </span>
          <h1 className="text-3xl font-black font-mono tracking-[0.2em] text-game-accent">
            {roomCode}
          </h1>
          <p className="text-sm text-muted-foreground">
            {room.players.length}/10 players currently in lobby. Enter your nickname to join!
          </p>
        </div>

        <form onSubmit={handleJoinViaShareLink} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="share-nickname" className="text-sm font-medium">
              Your Nickname
            </label>
            <Input
              id="share-nickname"
              value={joinNickname}
              onChange={(e) => {
                setJoinError(null);
                setJoinNickname(e.target.value.slice(0, 20));
              }}
              placeholder="Enter nickname…"
              className="h-12 font-medium"
              maxLength={20}
              autoFocus
            />
          </div>

          {joinError && (
            <div
              role="alert"
              className="rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
            >
              {joinError}
            </div>
          )}

          <Button
            type="submit"
            size="lg"
            disabled={!joinNickname.trim() || isJoining}
            className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
          >
            {isJoining ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin" /> Joining…
              </span>
            ) : (
              "Join Room"
            )}
          </Button>
        </form>
      </div>
    );
  }

  const isHost = Boolean(room.caller?.isHost);
  const isReady = Boolean(room.caller?.isReady);

  const playersList: Player[] = room.players.map((p) => ({
    id: p._id,
    name: p.nickname,
    status: p.isReady ? "ready" : "idle",
    isCurrentPlayer: p._id === room.caller?.playerId,
  }));

  const readyCount = room.players.filter((p) => p.isReady).length;
  const allReady = room.players.length >= 3 && room.players.every((p) => p.isReady);
  const canStart = allReady;

  return (
    <div className="flex flex-col min-h-dvh bg-background px-4 py-6 gap-5 max-w-lg mx-auto w-full">
      <div className="flex items-center justify-between">
        <NavBack href="/play" label="Modes" />
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setShowLeaveConfirm(true)}
          disabled={isLeaving}
          className="text-xs font-semibold text-destructive hover:text-destructive hover:bg-destructive/10 gap-1.5"
        >
          <LogOut className="h-3.5 w-3.5" />
          Leave Room
        </Button>
      </div>

      <ConfirmDialog
        open={showLeaveConfirm}
        title="Leave Room?"
        description="Are you sure you want to leave this room and return to the home page?"
        confirmLabel="Leave Room"
        isLoading={isLeaving}
        onConfirm={handleLeaveRoom}
        onCancel={() => setShowLeaveConfirm(false)}
      />

      <ConfirmDialog
        open={Boolean(kickTarget)}
        title={`Remove ${kickTarget?.name ?? "player"}?`}
        description="They will be removed from the room and their data for this lobby will be deleted."
        confirmLabel="Remove Player"
        isLoading={isKicking}
        onConfirm={handleKickPlayer}
        onCancel={() => setKickTarget(null)}
      />

      {/* Room code card */}
      <GameCard variant="accent" className="flex flex-col items-center gap-3 text-center">
        <p className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
          Room Code
        </p>
        <p className="text-4xl font-black tracking-[0.3em] font-mono text-game-accent">
          {roomCode}
        </p>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={copyCode} className="gap-1.5">
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied!" : "Copy"}
          </Button>
          <Button size="sm" variant="outline" className="gap-1.5" onClick={handleShare}>
            <Share2 className="h-3.5 w-3.5" />
            Share
          </Button>
        </div>
      </GameCard>

      {/* Players */}
      <section>
        <div className="flex items-center gap-2 mb-2">
          <Users className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
            Players ({room.players.length}/10) — {readyCount} ready
          </h2>
        </div>
        <PlayerList
          players={playersList}
          canKick={isHost}
          onKick={(id, name) => setKickTarget({ id, name })}
        />
      </section>

      {/* Settings */}
      <GameCard className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
            Word Packs ({room.settings.wordPackIds.length} selected)
          </p>
          {!isHost && (
            <span className="text-[10px] text-muted-foreground">Host controls</span>
          )}
        </div>

        {isHost ? (
          <div className="grid grid-cols-2 gap-2">
            {WORD_PACKS.map((pack) => {
              const active = room.settings.wordPackIds.includes(pack.id);
              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => handleTogglePack(pack.id)}
                  className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition-all text-xs font-semibold ${
                    active
                      ? "border-game-accent bg-game-accent/15 text-foreground"
                      : "border-border bg-card/50 text-muted-foreground hover:bg-card"
                  }`}
                >
                  <span className="truncate">{pack.label}</span>
                  {active && <Check className="h-3.5 w-3.5 text-game-accent shrink-0 ml-1" />}
                </button>
              );
            })}
            {uploadedPacks?.map((pack) => {
              const packKey = `uploaded:${pack.slug}`;
              const active = room.settings.wordPackIds.includes(packKey);
              return (
                <button
                  key={pack._id}
                  type="button"
                  onClick={() => handleTogglePack(packKey)}
                  className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition-all text-xs font-semibold ${
                    active
                      ? "border-game-accent bg-game-accent/15 text-foreground"
                      : "border-border bg-card/50 text-muted-foreground hover:bg-card"
                  }`}
                >
                  <span className="truncate">{pack.name}</span>
                  {active && <Check className="h-3.5 w-3.5 text-game-accent shrink-0 ml-1" />}
                </button>
              );
            })}
            {customPacks?.map((pack) => {
              const packKey = `custom:${pack._id}`;
              const active = room.settings.wordPackIds.includes(packKey);
              return (
                <button
                  key={pack._id}
                  type="button"
                  onClick={() => handleTogglePack(packKey)}
                  className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition-all text-xs font-semibold ${
                    active
                      ? "border-game-accent bg-game-accent/15 text-foreground"
                      : "border-border bg-card/50 text-muted-foreground hover:bg-card"
                  }`}
                >
                  <span className="truncate">✨ {pack.name}</span>
                  {active && <Check className="h-3.5 w-3.5 text-game-accent shrink-0 ml-1" />}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {room.settings.wordPackIds.map((id) => {
              const pack = WORD_PACKS.find((p) => p.id === id);
              const customName = room.customPackNames?.[id];
              return (
                <span
                  key={id}
                  className="text-xs font-medium px-2.5 py-1 rounded-lg bg-muted text-foreground"
                >
                  {pack?.label ?? (customName ? `✨ ${customName}` : id)}
                </span>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-border">
          <span className="text-sm text-muted-foreground">Imposters</span>
          {isHost ? (
            <div className="flex gap-1.5">
              {[1, 2, 3].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => handleSetImposterCount(count)}
                  className={`w-8 h-8 rounded-lg text-xs font-bold border transition-all ${
                    room.settings.imposterCount === count
                      ? "border-game-accent bg-game-accent text-game-accent-fg"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {count}
                </button>
              ))}
            </div>
          ) : (
            <span className="text-sm font-medium">{room.settings.imposterCount}</span>
          )}
        </div>
      </GameCard>

      {/* Lobby Chat (available while readying up) */}
      <RoomChat
        roomId={room.roomId}
        sessionToken={sessionToken}
        title="Lobby Chat"
      />

      {/* Bottom Actions */}
      <div className="mt-auto pt-4 flex flex-col gap-3">
        {!isHost && (
          <Button
            size="lg"
            variant={isReady ? "outline" : "default"}
            onClick={handleToggleReady}
            className={`w-full h-14 text-base font-bold rounded-2xl ${
              !isReady
                ? "bg-game-accent text-game-accent-fg hover:bg-game-accent/90"
                : "border-game-safe text-game-safe hover:bg-game-safe/10"
            }`}
          >
            {isReady ? "You are Ready ✓" : "I'm Ready!"}
          </Button>
        )}

        {isHost ? (
          <>
            <Button
              size="lg"
              onClick={handleStartGame}
              disabled={!canStart || isStarting}
              className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl disabled:opacity-50"
            >
              {isStarting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-5 w-5 animate-spin" /> Starting Game…
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  Start Game <ArrowRight className="h-5 w-5" />
                </span>
              )}
            </Button>
            {!canStart && (
              <p className="text-xs text-center text-muted-foreground">
                {room.players.length < 3
                  ? "Need at least 3 players to start"
                  : `Waiting for all players to be ready (${readyCount}/${room.players.length})`}
              </p>
            )}
          </>
        ) : (
          <div className="text-center text-sm text-muted-foreground animate-pulse py-2">
            Waiting for host to start the game…
          </div>
        )}
      </div>
    </div>
  );
}

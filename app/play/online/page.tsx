"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { getOrCreateGuestToken } from "@/lib/client/session";
import { getReadableErrorMessage } from "@/lib/client/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NavBack } from "@/components/layout/NavBack";
import { GameCard } from "@/components/game/GameCard";
import { WORD_PACKS } from "@/components/offline/LobbyView";
import { Plus, Check, ChevronDown, ChevronUp, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

export default function CreateOnlineRoomPage() {
  const router = useRouter();
  const createRoomMutation = useMutation(api.rooms.createRoom);
  const [sessionToken] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return getOrCreateGuestToken();
    }
    return "";
  });
  const customPacks = useQuery(
    api.wordPacks.listMyCustomPacks,
    sessionToken ? { sessionToken } : "skip",
  );
  const uploadedPacks = useQuery(api.wordPacks.listUploadedPacks, {});

  const [hostNickname, setHostNickname] = useState("");
  const [selectedPacks, setSelectedPacks] = useState<string[]>(["daily-life"]);
  const [imposterCount, setImposterCount] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  function togglePack(packId: string) {
    setSelectedPacks((prev) => {
      if (prev.includes(packId)) {
        if (prev.length <= 1) return prev;
        return prev.filter((id) => id !== packId);
      }
      return [...prev, packId];
    });
  }

  async function handleCreateRoom() {
    const nick = hostNickname.trim();
    if (!nick) {
      toast.error("Please enter your nickname.");
      return;
    }

    try {
      setIsCreating(true);
      const sessionToken = getOrCreateGuestToken();
      const res = await createRoomMutation({
        sessionToken,
        hostNickname: nick,
        settings: {
          imposterCount,
          wordPackId: selectedPacks[0] ?? "daily-life",
          wordPackIds: selectedPacks,
          discussionSeconds: 0,
          revealTimeout: false,
        },
      });

      toast.success(`Room ${res.roomCode} created!`);
      router.push(`/room/${res.roomCode}`);
    } catch (err: unknown) {
      const msg = getReadableErrorMessage(err, "Failed to create room.");
      toast.error(msg);
      setIsCreating(false);
    }
  }

  return (
    <div className="flex flex-col min-h-dvh bg-background px-4 py-6 gap-5 max-w-lg mx-auto w-full">
      <NavBack href="/play" label="Mode Select" />

      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-extrabold tracking-tight">Create Online Room</h1>
        <p className="text-sm text-muted-foreground">
          Host a private game room. Friends join on their own phones using your code.
        </p>
      </div>

      {/* Host Nickname */}
      <section className="flex flex-col gap-2">
        <label htmlFor="host-nickname" className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
          Your Nickname (Host)
        </label>
        <Input
          id="host-nickname"
          value={hostNickname}
          onChange={(e) => setHostNickname(e.target.value.slice(0, 20))}
          placeholder="e.g. Yash"
          className="h-12 text-base font-semibold"
          maxLength={20}
          autoFocus
        />
      </section>

      {/* Word Packs */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
            Word Packs ({selectedPacks.length} selected)
          </h2>
          <span className="text-[11px] text-muted-foreground">Select one or more</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {WORD_PACKS.map((pack) => {
            const isSelected = selectedPacks.includes(pack.id);
            return (
              <button
                key={pack.id}
                onClick={() => togglePack(pack.id)}
                className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all ${
                  isSelected
                    ? "border-game-accent bg-game-accent/15 text-foreground shadow-xs ring-1 ring-game-accent/30"
                    : "border-border bg-card text-muted-foreground hover:border-border/80 hover:bg-card/80"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-sm font-semibold">{pack.label}</span>
                  <div
                    className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                      isSelected
                        ? "bg-game-accent border-game-accent text-game-accent-fg"
                        : "border-muted-foreground/30"
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                  </div>
                </div>
                <span className="text-xs mt-1 opacity-70">{pack.description}</span>
              </button>
            );
          })}
          {uploadedPacks?.map((pack) => {
            const packKey = `uploaded:${pack.slug}`;
            const isSelected = selectedPacks.includes(packKey);
            return (
              <button
                key={pack._id}
                onClick={() => togglePack(packKey)}
                className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all ${
                  isSelected
                    ? "border-game-accent bg-game-accent/15 text-foreground shadow-xs ring-1 ring-game-accent/30"
                    : "border-border bg-card text-muted-foreground hover:border-border/80 hover:bg-card/80"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-sm font-semibold truncate">{pack.name}</span>
                  <div
                    className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                      isSelected
                        ? "bg-game-accent border-game-accent text-game-accent-fg"
                        : "border-muted-foreground/30"
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                  </div>
                </div>
                <span className="text-xs mt-1 opacity-70">
                  {pack.description || `${pack.entryCount} words`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom Packs */}
        <div className="flex items-center justify-between mt-4 mb-2">
          <span className="text-xs font-semibold tracking-widest uppercase text-muted-foreground flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-game-accent" />
            Custom Packs
          </span>
          <Link
            href="/packs"
            className="text-xs font-semibold text-game-accent hover:underline"
          >
            + Create / Manage
          </Link>
        </div>
        {customPacks && customPacks.length > 0 ? (
          <div className="grid grid-cols-2 gap-2">
            {customPacks.map((pack) => {
              const packKey = `custom:${pack._id}`;
              const isSelected = selectedPacks.includes(packKey);
              return (
                <button
                  key={pack._id}
                  onClick={() => togglePack(packKey)}
                  className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all ${
                    isSelected
                      ? "border-game-accent bg-game-accent/15 text-foreground shadow-xs ring-1 ring-game-accent/30"
                      : "border-border bg-card text-muted-foreground hover:border-border/80 hover:bg-card/80"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-sm font-semibold truncate">{pack.name}</span>
                    <div
                      className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                        isSelected
                          ? "bg-game-accent border-game-accent text-game-accent-fg"
                          : "border-muted-foreground/30"
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                    </div>
                  </div>
                  <span className="text-xs mt-1 opacity-70">
                    {pack.entries.length} custom words
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <Link
            href="/packs"
            className="block p-3 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground hover:border-game-accent/50 hover:text-foreground transition-colors"
          >
            No custom packs yet — tap to create your own word pack!
          </Link>
        )}
      </section>

      {/* Settings */}
      <section>
        <button
          onClick={() => setShowSettings((s) => !s)}
          className="flex items-center gap-1 text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-2 hover:text-foreground transition-colors"
        >
          Settings
          {showSettings ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>
        {showSettings && (
          <GameCard className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Imposters</p>
                <p className="text-xs text-muted-foreground">Usually 1 for 3–5 players</p>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8"
                  onClick={() => setImposterCount((c) => Math.max(1, c - 1))}
                  disabled={imposterCount <= 1}
                  aria-label="Decrease imposter count"
                >
                  <span className="text-lg leading-none">−</span>
                </Button>
                <span className="text-base font-bold w-4 text-center">{imposterCount}</span>
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8"
                  onClick={() => setImposterCount((c) => Math.min(3, c + 1))}
                  disabled={imposterCount >= 3}
                  aria-label="Increase imposter count"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </GameCard>
        )}
      </section>

      {/* Submit Button */}
      <div className="mt-auto pt-4">
        <Button
          onClick={handleCreateRoom}
          disabled={!hostNickname.trim() || isCreating}
          size="lg"
          className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
        >
          {isCreating ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin" /> Creating Room…
            </span>
          ) : (
            "Create & Enter Lobby"
          )}
        </Button>
      </div>
    </div>
  );
}

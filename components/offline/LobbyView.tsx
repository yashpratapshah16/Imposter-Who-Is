"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { getOrCreateGuestToken } from "@/lib/client/session";
import type { WordEntry } from "@/lib/game-core/types";
import { useOfflineGame } from "@/lib/offline/engine";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NavBack } from "@/components/layout/NavBack";
import { GameCard } from "@/components/game/GameCard";
import { Plus, X, ChevronDown, ChevronUp, Check, Sparkles } from "lucide-react";

export const WORD_PACKS = [
  { id: "daily-life", label: "Daily Life 🏠", description: "Food, home, chores" },
  { id: "food", label: "Food & Drink 🍕", description: "Dishes, ingredients, drinks" },
  { id: "bollywood", label: "Bollywood 🎬", description: "Movies, actors, songs" },
  { id: "sports", label: "Sports ⚽", description: "Cricket, football, players" },
  { id: "animals", label: "Animals 🐾", description: "Pets, wildlife, birds" },
  { id: "school", label: "School 📚", description: "Subjects, stationery, teachers" },
];

export function LobbyView() {
  const { setPlayers, updateSettings, startRound } = useOfflineGame();
  const [playerList, setPlayerList] = useState<string[]>([
    "Player 1",
    "Player 2",
    "Player 3",
  ]);
  const [nameInput, setNameInput] = useState("");
  const [selectedPacks, setSelectedPacks] = useState<string[]>(["daily-life"]);
  const [imposterCount, setImposterCount] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  const packPoolRef = useRef<Record<string, WordEntry[]>>({});
  const hasConvex = Boolean(process.env.NEXT_PUBLIC_CONVEX_URL);

  function updatePlayerName(idx: number, newName: string) {
    setPlayerList((prev) => {
      const updated = [...prev];
      updated[idx] = newName;
      return updated;
    });
  }

  function addPlayer() {
    const name = nameInput.trim();
    if (!name || playerList.length >= 10) return;
    setPlayerList((p) => [...p, name]);
    setNameInput("");
  }

  function removePlayer(idx: number) {
    if (playerList.length <= 3) return;
    setPlayerList((p) => p.filter((_, i) => i !== idx));
  }

  function togglePack(packId: string) {
    setSelectedPacks((prev) => {
      if (prev.includes(packId)) {
        if (prev.length <= 1) return prev; // Keep at least one pack selected
        return prev.filter((id) => id !== packId);
      }
      return [...prev, packId];
    });
  }

  function handleStart() {
    if (playerList.length < 3) return;
    const sanitizedNames = playerList.map(
      (name, i) => name.trim() || `Player ${i + 1}`,
    );
    const customWordPool = selectedPacks.flatMap(
      (id) => packPoolRef.current[id] ?? [],
    );
    setPlayers(sanitizedNames);
    updateSettings({
      wordPackId: selectedPacks[0] ?? "daily-life",
      wordPackIds: selectedPacks,
      customWordPool,
      imposterCount,
    });
    startRound();
  }

  const maxAllowedImposters = Math.max(1, Math.floor((playerList.length - 1) / 2));
  const canStart = playerList.length >= 3;

  return (
    <>
      <NavBack href="/play" label="Mode Select" />

      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-extrabold tracking-tight">Offline Game</h1>
        <p className="text-sm text-muted-foreground">
          Pass the device to each player when it&rsquo;s their turn.
        </p>
      </div>

      {/* Players Section with Direct In-Place Name Editing */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
            Players ({playerList.length}/10)
          </h2>
          <span className="text-[11px] text-muted-foreground">Tap any name to edit</span>
        </div>
        <ul className="flex flex-col gap-2 mb-3">
          {playerList.map((name, idx) => (
            <li
              key={idx}
              className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-1.5 focus-within:border-game-accent transition-colors shadow-xs"
            >
              <Input
                value={name}
                onChange={(e) => updatePlayerName(idx, e.target.value)}
                placeholder={`Player ${idx + 1}`}
                className="flex-1 h-9 border-none bg-transparent shadow-none px-1 text-sm font-semibold focus-visible:ring-0 text-foreground"
                maxLength={20}
                aria-label={`Player ${idx + 1} name`}
              />
              <button
                onClick={() => removePlayer(idx)}
                disabled={playerList.length <= 3}
                className="text-muted-foreground hover:text-destructive transition-colors disabled:opacity-20 disabled:cursor-not-allowed p-1.5 rounded"
                aria-label={`Remove Player ${idx + 1}`}
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
        {playerList.length < 10 && (
          <div className="flex gap-2">
            <Input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addPlayer()}
              placeholder="Add player name…"
              className="flex-1"
              maxLength={20}
            />
            <Button
              onClick={addPlayer}
              disabled={!nameInput.trim()}
              size="icon"
              variant="outline"
              aria-label="Add player"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        )}
      </section>

      {/* Word Packs Section with Multi-Select */}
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
        </div>

        {hasConvex && (
          <OfflineConvexPacks
            selectedPacks={selectedPacks}
            togglePack={togglePack}
            packPoolRef={packPoolRef}
          />
        )}
      </section>

      {/* Settings */}
      <section>
        <button
          onClick={() => setShowSettings((s) => !s)}
          className="flex items-center gap-1 text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-2 hover:text-foreground transition-colors"
        >
          Settings
          {showSettings ? (
            <ChevronUp className="h-3 w-3" />
          ) : (
            <ChevronDown className="h-3 w-3" />
          )}
        </button>
        {showSettings && (
          <GameCard className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Imposters</p>
                <p className="text-xs text-muted-foreground">
                  Usually 1 for 3–5 players
                </p>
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
                <span className="text-base font-bold w-4 text-center">
                  {imposterCount}
                </span>
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8"
                  onClick={() =>
                    setImposterCount((c) => Math.min(maxAllowedImposters, c + 1))
                  }
                  disabled={imposterCount >= maxAllowedImposters}
                  aria-label="Increase imposter count"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </GameCard>
        )}
      </section>

      {/* Start Button */}
      <div className="mt-auto pt-4">
        <Button
          onClick={handleStart}
          disabled={!canStart}
          size="lg"
          className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
        >
          Start Game
        </Button>
        {!canStart && (
          <p className="text-xs text-center text-muted-foreground mt-2">
            Need at least 3 players to start
          </p>
        )}
      </div>
    </>
  );
}

interface OfflineConvexPacksProps {
  selectedPacks: string[];
  togglePack: (packId: string) => void;
  packPoolRef: React.MutableRefObject<Record<string, WordEntry[]>>;
}

function OfflineConvexPacks({
  selectedPacks,
  togglePack,
  packPoolRef,
}: OfflineConvexPacksProps) {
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
  const uploadedPacks = useQuery(api.wordPacks.listUploadedPacksWithEntries, {});

  useEffect(() => {
    if (customPacks) {
      for (const pack of customPacks) {
        const key = `custom:${pack._id}`;
        packPoolRef.current[key] = pack.entries.map((entry, idx) => ({
          id: `custom-${pack._id}-${idx}`,
          answer: entry.answer,
          hintWord: entry.hintWord,
          aliases: entry.aliases,
          category: "custom",
          difficulty: "medium",
          locale: "en-IN",
          reviewStatus: "approved",
        }));
      }
    }

    if (uploadedPacks) {
      for (const pack of uploadedPacks) {
        const key = `uploaded:${pack.slug}`;
        packPoolRef.current[key] = pack.entries.map((entry, idx) => ({
          id: `uploaded-${pack.slug}-${idx}`,
          answer: entry.answer,
          hintWord: entry.hintWord,
          aliases: entry.aliases,
          category: "custom",
          difficulty:
            entry.difficulty === "medium" || entry.difficulty === "hard"
              ? entry.difficulty
              : "easy",
          locale: "en-IN",
          reviewStatus: "approved",
        }));
      }
    }
  }, [customPacks, uploadedPacks, packPoolRef]);

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold tracking-widest uppercase text-muted-foreground flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-game-accent" />
          Custom &amp; Extra Packs
        </span>
        <Link
          href="/packs"
          className="text-xs font-semibold text-game-accent hover:underline"
        >
          + Create / Manage
        </Link>
      </div>

      {(customPacks && customPacks.length > 0) || (uploadedPacks && uploadedPacks.length > 0) ? (
        <div className="grid grid-cols-2 gap-2">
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
                  {pack.description || `${pack.entries.length} words`}
                </span>
              </button>
            );
          })}

          {customPacks?.map((pack) => {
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
    </div>
  );
}

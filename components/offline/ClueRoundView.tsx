"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useOfflineGame } from "@/lib/offline/engine";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GameCard } from "@/components/game/GameCard";

export function ClueRoundView() {
  const { state, submitClue } = useOfflineGame();
  const [clueInput, setClueInput] = useState("");

  const currentTurnId = state.turnOrder[state.currentTurnIndex];
  const activePlayer = state.players.find((p) => p.id === currentTurnId);

  function handleSubmit() {
    const trimmed = clueInput.trim();
    if (!trimmed) {
      toast.error("Please type a clue.", { duration: 3000 });
      return;
    }
    if (/\s/.test(trimmed)) {
      toast.error("Clue must be a single word with no spaces.", { duration: 3000 });
      return;
    }
    if (state.clues.some((c) => c.clue.toUpperCase() === trimmed.toUpperCase())) {
      toast.error(`"${trimmed.toUpperCase()}" has already been used as a clue this round.`, {
        duration: 3000,
      });
      return;
    }
    submitClue(currentTurnId, trimmed);
    setClueInput("");
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <div className="flex justify-between items-center text-xs font-semibold tracking-widest uppercase text-muted-foreground">
          <span>Clue Round</span>
          <span>Turn {state.currentTurnIndex + 1} / {state.turnOrder.length}</span>
        </div>
        <h1 className="text-2xl font-extrabold">Give Your Clue</h1>
        <p className="text-sm text-muted-foreground">
          Pass the device to <strong className="text-game-accent">{activePlayer?.name}</strong>.
        </p>
      </div>

      {/* Clue Input Card */}
      <GameCard className="flex flex-col gap-4">
        <div>
          <span className="text-xs text-muted-foreground">Current Speaker</span>
          <p className="text-lg font-bold">{activePlayer?.name}</p>
        </div>

        <div className="flex flex-col gap-2">
          <Input
            value={clueInput}
            onChange={(e) => setClueInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            placeholder="Type your one-word or number clue…"
            className="text-base h-12"
            autoFocus
          />
        </div>

        <Button
          onClick={handleSubmit}
          size="lg"
          aria-label="Submit clue"
          className="w-full h-12 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-xl"
        >
          Submit Clue
        </Button>
      </GameCard>

      {/* Previously Submitted Clues */}
      {state.clues.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
            Submitted Clues ({state.clues.length})
          </h2>
          <ul className="flex flex-col gap-2">
            {state.clues.map((c, i) => (
              <li
                key={i}
                className="flex items-center justify-between p-3 rounded-xl bg-card border border-border"
              >
                <span className="text-sm font-medium">{c.playerName}</span>
                <span className="text-sm font-extrabold uppercase px-2 py-0.5 rounded bg-muted">
                  {c.clue}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

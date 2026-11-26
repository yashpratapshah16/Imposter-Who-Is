"use client";

import { useState } from "react";
import { useOfflineGame } from "@/lib/offline/engine";
import { Button } from "@/components/ui/button";

export function VotingView() {
  const { state, submitVote } = useOfflineGame();
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);
  const [isReadyToVote, setIsReadyToVote] = useState(false);

  // Find the first player who hasn't voted yet
  const activePlayers = state.players.filter((p) => !p.isEliminated);
  const currentVoter = activePlayers.find((p) => !p.hasVoted);

  // Privacy barrier
  if (!isReadyToVote) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-6 text-center my-auto">
        <div className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
          Voting Phase
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-base text-muted-foreground">Pass the device to</p>
          <h2 className="text-3xl font-black text-game-accent">
            {currentVoter?.name}
          </h2>
        </div>
        <p className="text-xs text-muted-foreground max-w-xs">
          Cast your vote in secret. Do not let others see your choice!
        </p>
        <Button
          size="lg"
          onClick={() => setIsReadyToVote(true)}
          className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
        >
          I am {currentVoter?.name}, Ready
        </Button>
      </div>
    );
  }

  // Voting candidates (all active players except the voter)
  const candidates = activePlayers.filter((p) => p.id !== currentVoter?.id);

  function handleConfirmVote() {
    if (!currentVoter || !selectedTarget) return;
    submitVote(currentVoter.id, selectedTarget);
    setSelectedTarget(null);
    setIsReadyToVote(false);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <div className="flex justify-between items-center text-xs font-semibold tracking-widest uppercase text-muted-foreground">
          <span>Voting</span>
          <span>Voter: {currentVoter?.name}</span>
        </div>
        <h1 className="text-2xl font-extrabold">Who is the Imposter?</h1>
        <p className="text-sm text-muted-foreground">
          Select the player you suspect the most.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        {candidates.map((cand) => {
          const isSelected = selectedTarget === cand.id;
          const playerClue = state.clues.find((c) => c.playerId === cand.id)?.clue;

          return (
            <button
              key={cand.id}
              onClick={() => setSelectedTarget(cand.id)}
              className={`flex items-center justify-between p-4 rounded-xl border text-left transition-all ${
                isSelected
                  ? "border-game-imposter bg-game-imposter/15 text-foreground"
                  : "border-border bg-card hover:bg-card/80 text-foreground"
              }`}
            >
              <div className="flex flex-col">
                <span className="font-bold text-base">{cand.name}</span>
                {playerClue && (
                  <span className="text-xs text-muted-foreground">
                    Clue: &ldquo;{playerClue}&rdquo;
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

      <div className="mt-auto pt-6">
        <Button
          onClick={handleConfirmVote}
          disabled={!selectedTarget}
          size="lg"
          className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
        >
          Confirm Vote
        </Button>
      </div>
    </div>
  );
}
